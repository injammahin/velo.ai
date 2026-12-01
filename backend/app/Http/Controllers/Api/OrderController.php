<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use App\Models\MiniApp;
use App\Models\Order;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    private function getVerifiedUserEmail(Request $request): ?string
    {
        $expected = (string) env('BANGLAOS_INTERNAL_SECRET', 'banglaos_internal_dev_secret_2026');
        $provided = (string) $request->header('X-BanglaOS-Secret', '');
        if ($expected === '' || !hash_equals($expected, $provided)) {
            return null;
        }
        $email = strtolower(trim((string) $request->header('X-User-Email', '')));
        return $email !== '' ? $email : null;
    }

    public function index(Request $request): JsonResponse
    {
        $slug = trim((string) $request->query('slug', ''));
        $codesParam = trim((string) $request->query('orderCodes', ''));
        $phoneParam = trim((string) $request->query('phone', ''));

        if ($slug === '') {
            return response()->json(['orders' => []]);
        }

        $app = MiniApp::where('slug', $slug)->first();
        if (!$app) {
            return response()->json(['orders' => []]);
        }

        $userEmail = $this->getVerifiedUserEmail($request);
        $isOwner = $userEmail && $app->owner_email && strtolower($app->owner_email) === $userEmail;

        if ($isOwner) {
            $orders = $app->orders()->get()->map(fn (Order $o) => $o->toApiArray())->values()->all();
            return response()->json(['orders' => $orders]);
        }

        if ($codesParam !== '') {
            $codes = array_filter(array_map('trim', explode(',', $codesParam)));
            if (empty($codes)) {
                return response()->json(['orders' => []]);
            }
            $orders = Order::where('mini_app_id', $app->id)
                ->whereIn('order_code', $codes)
                ->orderByDesc('created_at')
                ->get()
                ->map(fn (Order $o) => $o->toApiArray())
                ->values()
                ->all();

            return response()->json(['orders' => $orders]);
        }

        if ($phoneParam !== '') {
            $normalized = preg_replace('/\D+/', '', $phoneParam);
            $orders = Order::where('mini_app_id', $app->id)
                ->where('buyer_phone', 'like', '%' . ($normalized ?: $phoneParam) . '%')
                ->orderByDesc('created_at')
                ->limit(20)
                ->get()
                ->map(fn (Order $o) => $o->toApiArray())
                ->values()
                ->all();

            return response()->json(['orders' => $orders]);
        }

        return response()->json(['orders' => []]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => 'required|string',
            'buyerName' => 'required|string|max:191',
            'buyerPhone' => 'required|string|max:32',
            'deliveryAddress' => 'required|string',
            'deliveryZone' => 'nullable|string|in:inside_dhaka,outside_dhaka',
            'items' => 'required|array|min:1',
            'paymentMethod' => 'nullable|string|in:bkash,cod',
            'bkashTrxId' => 'nullable|string|max:64',
            'teamBuyId' => 'nullable|string|max:64',
        ]);

        $app = MiniApp::with('items')->where('slug', $data['slug'])->first();
        if (!$app) {
            return response()->json(['error' => 'Mini-App not found'], 404);
        }

        $zone = $data['deliveryZone'] ?? 'inside_dhaka';
        $paymentMethod = $data['paymentMethod'] ?? 'bkash';
        $isTeamBuy = !empty($data['teamBuyId']);

        $catalogByUid = $app->items->keyBy('item_uid');

        $order = DB::transaction(function () use ($app, $data, $zone, $paymentMethod, $isTeamBuy, $catalogByUid) {
            $subtotal = 0;
            $resolvedItems = [];

            foreach ($data['items'] as $entry) {
                $itemId = (string) ($entry['itemId'] ?? '');
                $qty = max(1, (int) ($entry['qty'] ?? 1));
                /** @var CatalogItem|null $catalogItem */
                $catalogItem = $catalogByUid->get($itemId);
                if (!$catalogItem) {
                    continue;
                }

                $unitPrice = $isTeamBuy ? (int) $catalogItem->group_price : (int) $catalogItem->price;
                $subtotal += $unitPrice * $qty;

                $resolvedItems[] = [
                    'itemId' => $catalogItem->item_uid,
                    'name' => $catalogItem->name,
                    'qty' => $qty,
                    'unitPrice' => $unitPrice,
                ];

                // Safely decrement stock
                $newStock = max(0, (int) $catalogItem->stock - $qty);
                $catalogItem->update(['stock' => $newStock]);
            }

            if (empty($resolvedItems)) {
                return null;
            }

            $deliveryFee = $zone === 'inside_dhaka'
                ? (int) $app->delivery_fee_inside_dhaka
                : (int) $app->delivery_fee_outside_dhaka;

            do {
                $code = 'BOS-' . random_int(1000, 9999);
            } while (Order::where('order_code', $code)->exists());

            return Order::create([
                'mini_app_id' => $app->id,
                'order_code' => $code,
                'slug' => $app->slug,
                'buyer_name' => trim($data['buyerName']),
                'buyer_phone' => trim($data['buyerPhone']),
                'delivery_address' => trim($data['deliveryAddress']),
                'delivery_zone' => $zone,
                'items_json' => $resolvedItems,
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'total_amount' => $subtotal + $deliveryFee,
                'payment_method' => $paymentMethod,
                'bkash_trx_id' => $paymentMethod === 'bkash' ? ($data['bkashTrxId'] ?? null) : null,
                'payment_status' => $paymentMethod === 'cod' ? 'cod' : 'pending_verification',
                'order_status' => 'new',
                'team_buy_id' => $data['teamBuyId'] ?? null,
            ]);
        });

        if (!$order) {
            return response()->json(['error' => 'No valid items in order'], 400);
        }

        MiniAppController::forgetAppCache($app->slug);

        return response()->json(['order' => $order->toApiArray()], 201);
    }

    public function update(Request $request, string $orderCode): JsonResponse
    {
        $order = Order::where('order_code', $orderCode)->first();
        if (!$order) {
            return response()->json(['error' => 'Order not found'], 404);
        }

        $app = $order->miniApp;
        $userEmail = $this->getVerifiedUserEmail($request);
        if (!$userEmail) {
            return response()->json(['error' => 'Sign in with Google to update orders.'], 401);
        }
        if (!$app || !$app->owner_email || strtolower($app->owner_email) !== $userEmail) {
            return response()->json(['error' => 'Only the shop owner can manage orders.'], 403);
        }

        $patch = $request->all();
        $updates = [];

        if (isset($patch['paymentStatus'])) {
            $updates['payment_status'] = $patch['paymentStatus'];
        }
        if (isset($patch['orderStatus'])) {
            $updates['order_status'] = $patch['orderStatus'];
        }
        if (array_key_exists('courierProvider', $patch)) {
            $updates['courier_provider'] = $patch['courierProvider'];
        }
        if (array_key_exists('courierTrackingId', $patch)) {
            $updates['courier_tracking_id'] = $patch['courierTrackingId'];
        }

        if (!empty($updates)) {
            $order->update($updates);
        }

        return response()->json(['order' => $order->fresh()->toApiArray()]);
    }
}
