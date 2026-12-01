<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TeamBuy extends Model
{
    protected $fillable = [
        'mini_app_id',
        'team_uid',
        'slug',
        'item_uid',
        'item_name',
        'regular_price',
        'group_price',
        'target_size',
        'members_json',
        'status',
        'expires_at',
    ];

    protected $casts = [
        'regular_price' => 'integer',
        'group_price' => 'integer',
        'target_size' => 'integer',
        'members_json' => 'array',
        'expires_at' => 'datetime',
    ];

    public function miniApp(): BelongsTo
    {
        return $this->belongsTo(MiniApp::class);
    }

    public function toApiArray(): array
    {
        return [
            'id' => $this->team_uid,
            'slug' => $this->slug,
            'itemId' => $this->item_uid,
            'itemName' => $this->item_name,
            'regularPrice' => (int) $this->regular_price,
            'groupPrice' => (int) $this->group_price,
            'targetSize' => (int) $this->target_size,
            'members' => $this->members_json ?? [],
            'status' => $this->status,
            'expiresAt' => $this->expires_at?->toISOString() ?? now()->addHours(2)->toISOString(),
        ];
    }
}
