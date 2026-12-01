<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MiniApp extends Model
{
    protected $fillable = [
        'slug',
        'owner_email',
        'owner_name',
        'title',
        'title_bn',
        'tagline',
        'category',
        'location',
        'delivery_note',
        'layout_mode',
        'collections',
        'template',
        'theme_color',
        'accent_color',
        'bkash_number',
        'whatsapp_number',
        'messenger_username',
        'delivery_fee_inside_dhaka',
        'delivery_fee_outside_dhaka',
        'group_buy_enabled',
        'is_active',
        'setup_completed',
        'prompt_source',
    ];

    protected $casts = [
        'delivery_fee_inside_dhaka' => 'integer',
        'delivery_fee_outside_dhaka' => 'integer',
        'group_buy_enabled' => 'boolean',
        'is_active' => 'boolean',
        'setup_completed' => 'boolean',
        'collections' => 'array',
    ];

    public function items(): HasMany
    {
        return $this->hasMany(CatalogItem::class)->orderBy('sort_order')->orderBy('id');
    }

    public function orders(): HasMany
    {
        return $this->hasMany(Order::class)->orderByDesc('created_at')->orderByDesc('id');
    }

    public function teamBuys(): HasMany
    {
        return $this->hasMany(TeamBuy::class)->orderByDesc('created_at')->orderByDesc('id');
    }

    public function toApiArray(): array
    {
        $items = $this->relationLoaded('items')
            ? $this->items
            : $this->items()->get();

        return [
            'slug' => $this->slug,
            'ownerEmail' => $this->owner_email,
            'ownerName' => $this->owner_name,
            'title' => $this->title,
            'titleBn' => $this->title_bn ?? '',
            'tagline' => $this->tagline,
            'category' => $this->category,
            'location' => $this->location ?: 'Dhaka, Bangladesh',
            'deliveryNote' => $this->delivery_note ?: 'Fast local delivery & Steadfast nationwide',
            'layoutMode' => $this->layout_mode === 'list' ? 'list' : 'grid',
            'collections' => array_values($this->collections ?? []),
            'template' => $this->template ?: 'fresh-mint',
            'themeColor' => $this->theme_color,
            'accentColor' => $this->accent_color,
            'bkashNumber' => $this->bkash_number,
            'whatsappNumber' => $this->whatsapp_number,
            'messengerUsername' => $this->messenger_username,
            'deliveryFeeInsideDhaka' => (int) $this->delivery_fee_inside_dhaka,
            'deliveryFeeOutsideDhaka' => (int) $this->delivery_fee_outside_dhaka,
            'groupBuyEnabled' => (bool) $this->group_buy_enabled,
            'isActive' => (bool) $this->is_active,
            'setupCompleted' => (bool) ($this->setup_completed ?? true),
            'promptSource' => $this->prompt_source,
            'createdAt' => $this->created_at?->toISOString() ?? now()->toISOString(),
            'items' => $items->map(fn (CatalogItem $item) => $item->toApiArray())->values()->all(),
        ];
    }
}
