<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CatalogItem;
use App\Models\MiniApp;
use App\Models\TeamBuy;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TeamBuyController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'slug' => 'required|string',
            'itemId' => 'nullable|string',
            'userName' => 'nullable|string|max:191',
            'userPhone' => 'nullable|string|max:32',
            'teamId' => 'nullable|string|max:64',
        ]);

        $app = MiniApp::with('items')->where('slug', $data['slug'])->first();
        if (!$app) {
            return response()->json(['error' => 'Mini-App not found'], 404);
        }

        if (!empty($data['teamId'])) {
            $existing = TeamBuy::where('team_uid', $data['teamId'])->first();
            if (!$existing) {
                return response()->json(['error' => 'Team deal expired or not found'], 404);
            }

            $members = $existing->members_json ?? [];
            $userPhone = $data['userPhone'] ?: ('017' . random_int(10000000, 99999999));
            $alreadyJoined = collect($members)->contains(fn ($m) => ($m['phone'] ?? '') === $userPhone);

            if (!$alreadyJoined) {
                $members[] = [
                    'name' => $data['userName'] ?: 'Friend',
                    'phone' => $userPhone,
                    'joinedAt' => now()->toISOString(),
                ];
            }

            $status = count($members) >= $existing->target_size ? 'unlocked' : $existing->status;

            $existing->update([
                'members_json' => $members,
                'status' => $status,
            ]);

            MiniAppController::forgetAppCache($app->slug);

            return response()->json(['teamBuy' => $existing->fresh()->toApiArray()]);
        }

        /** @var CatalogItem|null $item */
        $item = $app->items->firstWhere('item_uid', $data['itemId'] ?? '');
        if (!$item) {
            return response()->json(['error' => 'Item not found'], 404);
        }

        $teamBuy = TeamBuy::create([
            'mini_app_id' => $app->id,
            'team_uid' => 'team-' . strtolower(Str::random(6)),
            'slug' => $app->slug,
            'item_uid' => $item->item_uid,
            'item_name' => $item->name,
            'regular_price' => (int) $item->price,
            'group_price' => (int) $item->group_price,
            'target_size' => max(2, (int) $item->min_group_size),
            'members_json' => [
                [
                    'name' => $data['userName'] ?: 'Squad Leader',
                    'phone' => $data['userPhone'] ?: '01700000000',
                    'joinedAt' => now()->toISOString(),
                ],
            ],
            'status' => 'open',
            'expires_at' => now()->addHours(2),
        ]);

        MiniAppController::forgetAppCache($app->slug);

        return response()->json(['teamBuy' => $teamBuy->toApiArray()], 201);
    }
}
