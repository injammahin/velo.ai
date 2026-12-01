<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use App\Models\MiniApp;
use App\Models\Order;
use App\Models\TeamBuy;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AdminController extends Controller
{
    private function getVerifiedAdmin(Request $request): ?User
    {
        $expected = (string) env('BANGLAOS_INTERNAL_SECRET', 'banglaos_internal_dev_secret_2026');
        $provided = (string) $request->header('X-BanglaOS-Secret', '');
        if ($expected === '' || !hash_equals($expected, $provided)) {
            return null;
        }
        $email = strtolower(trim((string) $request->header('X-User-Email', '')));
        if ($email === '') {
            return null;
        }
        $user = User::where('email', $email)->where('is_admin', true)->first();
        return $user;
    }

    public function login(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => 'required|email',
            'password' => 'required|string',
        ]);

        $user = User::where('email', strtolower(trim($data['email'])))
            ->where('is_admin', true)
            ->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['error' => 'Invalid admin email or password.'], 401);
        }

        return response()->json([
            'user' => [
                'email' => $user->email,
                'name' => $user->name,
                'isAdmin' => true,
            ],
        ]);
    }

    public function overview(Request $request): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $apps = MiniApp::with('items')
            ->withCount('orders')
            ->withSum('orders as total_revenue', 'total_amount')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->map(function (MiniApp $app) {
                $arr = $app->toApiArray();
                $arr['ordersCount'] = (int) ($app->orders_count ?? 0);
                $arr['totalRevenue'] = (int) ($app->total_revenue ?? 0);
                return $arr;
            })
            ->values()
            ->all();

        $orders = Order::orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(200)
            ->get()
            ->map(fn (Order $o) => $o->toApiArray())
            ->values()
            ->all();

        $teamBuys = TeamBuy::orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(100)
            ->get()
            ->map(fn (TeamBuy $tb) => $tb->toApiArray())
            ->values()
            ->all();

        $stats = [
            'totalShops' => count($apps),
            'activeShops' => collect($apps)->where('isActive', true)->count(),
            'inactiveShops' => collect($apps)->where('isActive', false)->count(),
            'totalProducts' => CatalogItem::count(),
            'totalOrders' => Order::count(),
            'totalRevenue' => (int) Order::sum('total_amount'),
            'paidOrders' => Order::where('payment_status', 'paid')->count(),
            'pendingOrders' => Order::whereIn('order_status', ['new', 'placed'])->count(),
            'activeTeamBuys' => TeamBuy::where('status', 'open')->count(),
        ];

        return response()->json([
            'stats' => $stats,
            'apps' => $apps,
            'orders' => $orders,
            'teamBuys' => $teamBuys,
        ]);
    }

    public function updateShop(Request $request, string $slug): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $app = MiniApp::where('slug', $slug)->first();
        if (!$app) {
            return response()->json(['error' => 'Shop not found.'], 404);
        }

        $patch = $request->all();
        $updates = [];

        $map = [
            'title' => 'title',
            'titleBn' => 'title_bn',
            'tagline' => 'tagline',
            'category' => 'category',
            'bkashNumber' => 'bkash_number',
            'whatsappNumber' => 'whatsapp_number',
            'groupBuyEnabled' => 'group_buy_enabled',
            'isActive' => 'is_active',
        ];

        foreach ($map as $camel => $snake) {
            if (array_key_exists($camel, $patch)) {
                $updates[$snake] = $patch[$camel];
            }
        }

        if (!empty($updates)) {
            $app->update($updates);
        }

        MiniAppController::forgetAppCache($slug);

        return response()->json(['app' => $app->fresh('items')->toApiArray()]);
    }

    public function deleteShop(Request $request, string $slug): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $app = MiniApp::where('slug', $slug)->first();
        if (!$app) {
            return response()->json(['error' => 'Shop not found.'], 404);
        }

        $app->delete();
        MiniAppController::forgetAppCache($slug);

        return response()->json(['deleted' => true, 'slug' => $slug]);
    }

    public function updateOrder(Request $request, string $orderCode): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $order = Order::where('order_code', $orderCode)->first();
        if (!$order) {
            return response()->json(['error' => 'Order not found.'], 404);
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

    public function deleteOrder(Request $request, string $orderCode): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $order = Order::where('order_code', $orderCode)->first();
        if (!$order) {
            return response()->json(['error' => 'Order not found.'], 404);
        }

        $order->delete();

        return response()->json(['deleted' => true, 'orderCode' => $orderCode]);
    }

    public function deleteTeamBuy(Request $request, string $teamUid): JsonResponse
    {
        if (!$this->getVerifiedAdmin($request)) {
            return response()->json(['error' => 'Admin access required.'], 403);
        }

        $tb = TeamBuy::where('team_uid', $teamUid)->first();
        if (!$tb) {
            return response()->json(['error' => 'Team-Buy not found.'], 404);
        }

        $slug = $tb->slug;
        $tb->delete();
        MiniAppController::forgetAppCache($slug);

        return response()->json(['deleted' => true, 'id' => $teamUid]);
    }
}
