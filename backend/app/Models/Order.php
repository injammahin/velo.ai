<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Order extends Model
{
    protected $fillable = [
        'mini_app_id',
        'order_code',
        'slug',
        'buyer_name',
        'buyer_phone',
        'delivery_address',
        'delivery_zone',
        'items_json',
        'subtotal',
        'delivery_fee',
        'total_amount',
        'payment_method',
        'bkash_trx_id',
        'payment_status',
        'order_status',
        'courier_provider',
        'courier_tracking_id',
        'team_buy_id',
    ];

    protected $casts = [
        'items_json' => 'array',
        'subtotal' => 'integer',
        'delivery_fee' => 'integer',
        'total_amount' => 'integer',
    ];

    public function miniApp(): BelongsTo
    {
        return $this->belongsTo(MiniApp::class);
    }

    public function toApiArray(): array
    {
        return [
            'orderCode' => $this->order_code,
            'slug' => $this->slug,
            'buyerName' => $this->buyer_name,
            'buyerPhone' => $this->buyer_phone,
            'deliveryAddress' => $this->delivery_address,
            'deliveryZone' => $this->delivery_zone,
            'items' => $this->items_json ?? [],
            'subtotal' => (int) $this->subtotal,
            'deliveryFee' => (int) $this->delivery_fee,
            'totalAmount' => (int) $this->total_amount,
            'paymentMethod' => $this->payment_method,
            'bkashTrxId' => $this->bkash_trx_id,
            'paymentStatus' => $this->payment_status,
            'orderStatus' => $this->order_status,
            'courierProvider' => $this->courier_provider,
            'courierTrackingId' => $this->courier_tracking_id,
            'teamBuyId' => $this->team_buy_id,
            'createdAt' => $this->created_at?->toISOString() ?? now()->toISOString(),
        ];
    }
}
