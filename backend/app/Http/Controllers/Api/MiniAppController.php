<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use App\Models\MiniApp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class MiniAppController extends Controller
{
    public const CACHE_ALL_APPS = 'banglaos:apps:all';

    public static function appCacheKey(string $slug): string
    {
        return "banglaos:app:{$slug}";
    }

    public static function teamBuysCacheKey(string $slug): string
    {
        return "banglaos:teambuys:{$slug}";
    }

    public static function forgetAppCache(string $slug): void
    {
        Cache::forget(self::CACHE_ALL_APPS);
        Cache::forget(self::appCacheKey($slug));
        Cache::forget(self::teamBuysCacheKey($slug));
    }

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
        $q = trim((string) $request->query('q', ''));
        $category = trim((string) $request->query('category', ''));
        $owner = strtolower(trim((string) $request->query('owner', '')));

        if ($q === '' && $category === '' && $owner === '') {
            $apps = Cache::remember(self::CACHE_ALL_APPS, 300, function () {
                return MiniApp::with('items')
                    ->where('is_active', true)
                    ->orderByDesc('created_at')
                    ->orderByDesc('id')
                    ->get()
                    ->map(fn (MiniApp $app) => $app->toApiArray())
                    ->values()
                    ->all();
            });

            return response()->json(['apps' => $apps]);
        }

        $query = MiniApp::with('items')
            ->where('is_active', true)
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        if ($category !== '' && $category !== 'all') {
            $query->where('category', $category);
        }
        if ($owner !== '') {
            $query->where('owner_email', $owner);
        }
        if ($q !== '') {
            $like = '%' . $q . '%';
            $query->where(function ($sub) use ($like) {
                $sub->where('title', 'like', $like)
                    ->orWhere('title_bn', 'like', $like)
                    ->orWhere('tagline', 'like', $like)
                    ->orWhere('slug', 'like', $like);
            });
        }

        $apps = $query->get()->map(fn (MiniApp $app) => $app->toApiArray())->values()->all();
        return response()->json(['apps' => $apps]);
    }

    public function store(Request $request): JsonResponse
    {
        $userEmail = $this->getVerifiedUserEmail($request);
        if (!$userEmail) {
            return response()->json(['error' => 'Please sign in with Google to create your shop.'], 401);
        }

        $payload = $request->validate([
            'slug' => 'required|string|max:120',
            'ownerName' => 'nullable|string|max:191',
            'title' => 'required|string|max:255',
            'titleBn' => 'nullable|string|max:255',
            'tagline' => 'required|string|max:500',
            'category' => 'required|string|max:80',
            'location' => 'nullable|string|max:191',
            'deliveryNote' => 'nullable|string|max:255',
            'layoutMode' => 'nullable|in:grid,list',
            'collections' => 'nullable|array',
            'themeColor' => 'nullable|string|max:32',
            'primaryColor' => 'nullable|string|max:32',
            'accentColor' => 'nullable|string|max:32',
            'bkashNumber' => 'required|string|max:32',
            'whatsappNumber' => 'nullable|string|max:32',
            'messengerUsername' => 'nullable|string|max:120',
            'deliveryFeeInsideDhaka' => 'nullable|integer|min:0',
            'deliveryFeeOutsideDhaka' => 'nullable|integer|min:0',
            'groupBuyEnabled' => 'nullable|boolean',
            'promptSource' => 'nullable|string',
            'items' => 'required|array|min:1',
        ]);

        // Ensure unique slug if collision happens
        $baseSlug = $payload['slug'];
        $slug = $baseSlug;
        if (MiniApp::where('slug', $slug)->exists()) {
            $slug = $baseSlug . '-' . substr(uniqid('', true), -4);
        }

        $miniApp = DB::transaction(function () use ($payload, $slug, $userEmail, $request) {
            $app = MiniApp::create([
                'slug' => $slug,
                'owner_email' => $userEmail,
                'owner_name' => $payload['ownerName'] ?? $request->header('X-User-Name'),
                'title' => $payload['title'],
                'title_bn' => $payload['titleBn'] ?? '',
                'tagline' => $payload['tagline'],
                'category' => $payload['category'],
                'location' => $payload['location'] ?? null,
                'delivery_note' => $payload['deliveryNote'] ?? null,
                'layout_mode' => $payload['layoutMode'] ?? 'grid',
                'collections' => MiniApp::normalizeCategories($payload['collections'] ?? []),
                // Owner confirms these in the first-visit setup sheet.
                'theme_color' => $payload['themeColor'] ?? $payload['primaryColor'] ?? '#1F9D6F',
                'accent_color' => $payload['accentColor'] ?? '#F59E0B',
                'bkash_number' => $payload['bkashNumber'],
                'whatsapp_number' => $payload['whatsappNumber'] ?? null,
                'messenger_username' => $payload['messengerUsername'] ?? null,
                'delivery_fee_inside_dhaka' => (int) ($payload['deliveryFeeInsideDhaka'] ?? 70),
                'delivery_fee_outside_dhaka' => (int) ($payload['deliveryFeeOutsideDhaka'] ?? 130),
                'group_buy_enabled' => (bool) ($payload['groupBuyEnabled'] ?? true),
                'prompt_source' => $payload['promptSource'] ?? '',
                'setup_completed' => false,
            ]);

            $this->syncItems($app, $payload['items']);
            return $app->load('items');
        });

        self::forgetAppCache($miniApp->slug);

        return response()->json(['app' => $miniApp->toApiArray()], 201);
    }

    public function show(Request $request, string $slug): JsonResponse
    {
        $appData = Cache::remember(self::appCacheKey($slug), 300, function () use ($slug) {
            $app = MiniApp::with('items')->where('slug', $slug)->first();
            return $app ? $app->toApiArray() : null;
        });

        if (!$appData) {
            return response()->json(['error' => 'Mini-App not found'], 404);
        }

        $userEmail = $this->getVerifiedUserEmail($request);
        $isOwner = $userEmail && !empty($appData['ownerEmail']) && strtolower($appData['ownerEmail']) === $userEmail;

        if (($appData['isActive'] ?? true) === false && !$isOwner) {
            return response()->json(['error' => 'This shop has been deactivated by an administrator.'], 404);
        }

        $teamBuys = Cache::remember(self::teamBuysCacheKey($slug), 60, function () use ($slug) {
            $app = MiniApp::where('slug', $slug)->first();
            if (!$app) {
                return [];
            }
            return $app->teamBuys()->get()->map(fn ($tb) => $tb->toApiArray())->values()->all();
        });

        $orders = [];
        if ($isOwner) {
            $miniApp = MiniApp::where('slug', $slug)->first();
            if ($miniApp) {
                $orders = $miniApp->orders()->get()->map(fn ($o) => $o->toApiArray())->values()->all();
            }
        }

        return response()->json([
            'app' => $appData,
            'orders' => $orders,
            'teamBuys' => $teamBuys,
        ]);
    }

    public function update(Request $request, string $slug): JsonResponse
    {
        $app = MiniApp::where('slug', $slug)->first();
        if (!$app) {
            return response()->json(['error' => 'Mini-App not found'], 404);
        }

        $userEmail = $this->getVerifiedUserEmail($request);
        if (!$userEmail) {
            return response()->json(['error' => 'Sign in with Google to update this shop.'], 401);
        }
        if (!$app->owner_email || strtolower($app->owner_email) !== $userEmail) {
            return response()->json(['error' => 'Only the shop owner can edit this shop.'], 403);
        }

        $patch = $request->all();

        $updated = DB::transaction(function () use ($app, $patch) {
            $map = [
                'title' => 'title',
                'titleBn' => 'title_bn',
                'tagline' => 'tagline',
                'category' => 'category',
                'location' => 'location',
                'deliveryNote' => 'delivery_note',
                'layoutMode' => 'layout_mode',
                'collections' => 'collections',
                'categories' => 'collections',
                'template' => 'template',
                'logoUrl' => 'logo_url',
                'coverUrl' => 'cover_url',
                'themeColor' => 'theme_color',
                'accentColor' => 'accent_color',
                'bkashNumber' => 'bkash_number',
                'whatsappNumber' => 'whatsapp_number',
                'messengerUsername' => 'messenger_username',
                'deliveryFeeInsideDhaka' => 'delivery_fee_inside_dhaka',
                'deliveryFeeOutsideDhaka' => 'delivery_fee_outside_dhaka',
                'groupBuyEnabled' => 'group_buy_enabled',
                'setupCompleted' => 'setup_completed',
            ];

            $updates = [];
            foreach ($map as $camel => $snake) {
                if (array_key_exists($camel, $patch)) {
                    $updates[$snake] = $patch[$camel];
                }
            }

            if (array_key_exists('collections', $updates)) {
                $updates['collections'] = MiniApp::normalizeCategories($updates['collections']);
            }
            foreach (['logo_url', 'cover_url'] as $imgCol) {
                if (array_key_exists($imgCol, $updates) && ($updates[$imgCol] === '' || $updates[$imgCol] === false)) {
                    $updates[$imgCol] = null;
                }
            }

            if (!empty($updates)) {
                $app->update($updates);
            }

            if (isset($patch['items']) && is_array($patch['items'])) {
                $this->syncItems($app, $patch['items']);
            }

            return $app->fresh('items');
        });

        self::forgetAppCache($slug);

        return response()->json(['app' => $updated->toApiArray()]);
    }

    public function destroy(Request $request, string $slug): JsonResponse
    {
        $app = MiniApp::where('slug', $slug)->first();
        if (!$app) {
            return response()->json(['error' => 'Mini-App not found'], 404);
        }

        $userEmail = $this->getVerifiedUserEmail($request);
        if (!$userEmail) {
            return response()->json(['error' => 'Sign in with Google to delete this shop.'], 401);
        }
        if (!$app->owner_email || strtolower($app->owner_email) !== $userEmail) {
            return response()->json(['error' => 'Only the shop owner can delete this shop.'], 403);
        }

        $app->delete();
        self::forgetAppCache($slug);

        return response()->json(['deleted' => true, 'slug' => $slug]);
    }

    private function syncItems(MiniApp $app, array $items): void
    {
        $keptUids = [];
        foreach (array_values($items) as $index => $itemData) {
            $uid = (string) ($itemData['id'] ?? ('item-' . ($index + 1)));
            $keptUids[] = $uid;

            CatalogItem::updateOrCreate(
                [
                    'mini_app_id' => $app->id,
                    'item_uid' => $uid,
                ],
                [
                    'name' => (string) ($itemData['name'] ?? 'Product'),
                    'name_bn' => $itemData['nameBn'] ?? '',
                    'description' => (string) ($itemData['description'] ?? ''),
                    'price' => max(0, (int) ($itemData['price'] ?? 0)),
                    'group_price' => max(0, (int) ($itemData['groupPrice'] ?? ($itemData['price'] ?? 0))),
                    'min_group_size' => max(2, (int) ($itemData['minGroupSize'] ?? 3)),
                    'image_emoji' => (string) ($itemData['imageEmoji'] ?? '🛍️'),
                    'image_url' => $itemData['imageUrl'] ?? null,
                    'badge' => $itemData['badge'] ?? null,
                    'collection' => isset($itemData['collection']) && $itemData['collection'] !== ''
                        ? mb_substr((string) $itemData['collection'], 0, 80)
                        : null,
                    'stock' => max(0, (int) ($itemData['stock'] ?? 0)),
                    'sort_order' => $index,
                ]
            );
        }

        CatalogItem::where('mini_app_id', $app->id)
            ->whereNotIn('item_uid', $keptUids)
            ->delete();
    }
}
