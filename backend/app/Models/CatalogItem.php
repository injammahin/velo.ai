<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CatalogItem extends Model
{
    protected $fillable = [
        'mini_app_id',
        'item_uid',
        'name',
        'name_bn',
        'description',
        'price',
        'group_price',
        'min_group_size',
        'image_emoji',
        'image_url',
        'badge',
        'collection',
        'stock',
        'sort_order',
    ];

    protected $casts = [
        'price' => 'integer',
        'group_price' => 'integer',
        'min_group_size' => 'integer',
        'stock' => 'integer',
        'sort_order' => 'integer',
    ];

    public function miniApp(): BelongsTo
    {
        return $this->belongsTo(MiniApp::class);
    }

    public function toApiArray(): array
    {
        $data = [
            'id' => $this->item_uid,
            'name' => $this->name,
            'nameBn' => $this->name_bn ?? '',
            'description' => $this->description,
            'price' => (int) $this->price,
            'groupPrice' => (int) $this->group_price,
            'minGroupSize' => (int) $this->min_group_size,
            'imageEmoji' => $this->image_emoji ?: '🛍️',
            'stock' => (int) $this->stock,
        ];

        if ($this->image_url !== null && $this->image_url !== '') {
            $data['imageUrl'] = $this->image_url;
        }
        if ($this->badge !== null && $this->badge !== '') {
            $data['badge'] = $this->badge;
        }
        if ($this->collection !== null && $this->collection !== '') {
            $data['collection'] = $this->collection;
        }

        return $data;
    }
}
