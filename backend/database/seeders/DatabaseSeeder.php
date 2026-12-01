<?php

namespace Database\Seeders;

use App\Models\CatalogItem;
use App\Models\MiniApp;
use App\Models\Order;
use App\Models\TeamBuy;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'mahin@gmail.com'],
            [
                'name' => 'Mahin (Admin)',
                'password' => Hash::make('Mahin@5507'),
                'is_admin' => true,
            ]
        );
        $jsonPath = base_path('../frontend/data/banglaos-db.json');
        if (!File::exists($jsonPath)) {
            $this->command?->warn('banglaos-db.json not found, skipping JSON import.');
            return;
        }

        $data = json_decode(File::get($jsonPath), true);
        if (!is_array($data)) {
            return;
        }

        $slugToApp = [];

        foreach ($data['apps'] ?? [] as $appData) {
            $createdAt = isset($appData['createdAt']) ? Carbon::parse($appData['createdAt']) : now();

            $miniApp = MiniApp::updateOrCreate(
                ['slug' => $appData['slug']],
                [
                    'owner_email' => isset($appData['ownerEmail']) ? strtolower((string) $appData['ownerEmail']) : null,
                    'owner_name' => $appData['ownerName'] ?? null,
                    'title' => $appData['title'] ?? 'Untitled Shop',
                    'title_bn' => $appData['titleBn'] ?? null,
                    'tagline' => $appData['tagline'] ?? '',
                    'category' => $appData['category'] ?? 'fashion',
                    'theme_color' => $appData['themeColor'] ?? '#047857',
                    'accent_color' => $appData['accentColor'] ?? '#f59e0b',
                    'bkash_number' => $appData['bkashNumber'] ?? '01711-000000',
                    'whatsapp_number' => $appData['whatsappNumber'] ?? null,
                    'messenger_username' => $appData['messengerUsername'] ?? null,
                    'delivery_fee_inside_dhaka' => (int) ($appData['deliveryFeeInsideDhaka'] ?? 70),
                    'delivery_fee_outside_dhaka' => (int) ($appData['deliveryFeeOutsideDhaka'] ?? 130),
                    'group_buy_enabled' => (bool) ($appData['groupBuyEnabled'] ?? true),
                    'prompt_source' => $appData['promptSource'] ?? '',
                    'created_at' => $createdAt,
                ]
            );

            $slugToApp[$miniApp->slug] = $miniApp;

            foreach ($appData['items'] ?? [] as $index => $itemData) {
                CatalogItem::updateOrCreate(
                    [
                        'mini_app_id' => $miniApp->id,
                        'item_uid' => (string) ($itemData['id'] ?? 'item-' . ($index + 1)),
                    ],
                    [
                        'name' => $itemData['name'] ?? 'Product',
                        'name_bn' => $itemData['nameBn'] ?? null,
                        'description' => $itemData['description'] ?? '',
                        'price' => (int) ($itemData['price'] ?? 0),
                        'group_price' => (int) ($itemData['groupPrice'] ?? ($itemData['price'] ?? 0)),
                        'min_group_size' => (int) ($itemData['minGroupSize'] ?? 3),
                        'image_emoji' => $itemData['imageEmoji'] ?? '🛍️',
                        'image_url' => $itemData['imageUrl'] ?? null,
                        'badge' => $itemData['badge'] ?? null,
                        'stock' => (int) ($itemData['stock'] ?? 20),
                        'sort_order' => $index,
                    ]
                );
            }
        }

        foreach ($data['orders'] ?? [] as $orderData) {
            $miniApp = $slugToApp[$orderData['slug'] ?? ''] ?? MiniApp::where('slug', $orderData['slug'] ?? '')->first();
            if (!$miniApp) {
                continue;
            }

            Order::updateOrCreate(
                ['order_code' => $orderData['orderCode']],
                [
                    'mini_app_id' => $miniApp->id,
                    'slug' => $miniApp->slug,
                    'buyer_name' => $orderData['buyerName'] ?? 'Customer',
                    'buyer_phone' => $orderData['buyerPhone'] ?? '',
                    'delivery_address' => $orderData['deliveryAddress'] ?? '',
                    'delivery_zone' => $orderData['deliveryZone'] ?? 'inside_dhaka',
                    'items_json' => $orderData['items'] ?? [],
                    'subtotal' => (int) ($orderData['subtotal'] ?? 0),
                    'delivery_fee' => (int) ($orderData['deliveryFee'] ?? 0),
                    'total_amount' => (int) ($orderData['totalAmount'] ?? 0),
                    'payment_method' => $orderData['paymentMethod'] ?? 'bkash',
                    'bkash_trx_id' => $orderData['bkashTrxId'] ?? null,
                    'payment_status' => $orderData['paymentStatus'] ?? 'pending',
                    'order_status' => $orderData['orderStatus'] ?? 'placed',
                    'courier_provider' => $orderData['courierProvider'] ?? null,
                    'courier_tracking_id' => $orderData['courierTrackingId'] ?? null,
                    'team_buy_id' => $orderData['teamBuyId'] ?? null,
                    'created_at' => isset($orderData['createdAt']) ? Carbon::parse($orderData['createdAt']) : now(),
                ]
            );
        }

        foreach ($data['teamBuys'] ?? [] as $teamData) {
            $miniApp = $slugToApp[$teamData['slug'] ?? ''] ?? MiniApp::where('slug', $teamData['slug'] ?? '')->first();
            if (!$miniApp) {
                continue;
            }

            TeamBuy::updateOrCreate(
                ['team_uid' => $teamData['id']],
                [
                    'mini_app_id' => $miniApp->id,
                    'slug' => $miniApp->slug,
                    'item_uid' => $teamData['itemId'] ?? 'item-1',
                    'item_name' => $teamData['itemName'] ?? 'Item',
                    'regular_price' => (int) ($teamData['regularPrice'] ?? 0),
                    'group_price' => (int) ($teamData['groupPrice'] ?? 0),
                    'target_size' => (int) ($teamData['targetSize'] ?? 3),
                    'members_json' => $teamData['members'] ?? [],
                    'status' => $teamData['status'] ?? 'open',
                    'expires_at' => isset($teamData['expiresAt']) ? Carbon::parse($teamData['expiresAt']) : now()->addHours(2),
                ]
            );
        }

        // Copy existing uploaded images to Laravel storage
        $srcUploads = base_path('../frontend/data/uploads');
        $dstUploads = storage_path('app/public/uploads');
        if (File::isDirectory($srcUploads)) {
            File::ensureDirectoryExists($dstUploads);
            foreach (File::files($srcUploads) as $file) {
                $target = $dstUploads . DIRECTORY_SEPARATOR . $file->getFilename();
                if (!File::exists($target)) {
                    File::copy($file->getPathname(), $target);
                }
            }
        }
    }
}
