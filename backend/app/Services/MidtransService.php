<?php

namespace App\Services;

use App\Models\Order;
use GuzzleHttp\Client;

class MidtransService
{
    private Client $http;

    public function __construct()
    {
        // Switch base URI depending on environment flag
        $base = config('services.midtrans.is_production')
            ? 'https://app.midtrans.com/snap/v1/'
            : 'https://app.sandbox.midtrans.com/snap/v1/';
        $this->http = new Client([
            'base_uri' => $base,
            'timeout' => 15,
        ]);
    }

    /**
     * Create a Snap transaction and return array with token, redirect_url, order_id
     */
    public function createSnap(Order $order, array $summary, array $data, $user): array
    {
        $serverKey = config('services.midtrans.server_key');
        if (!$serverKey) return [];

        $frontend = config('app.frontend_url', env('FRONTEND_URL', 'http://localhost:3000'));
        $mtOrderId = 'ORD-'.$order->id.'-'.time();

        $order->loadMissing('shippingAddress');
        $shipping = $data['shipping'] ?? [];
        if (empty($shipping) && $order->shippingAddress) {
            $addr = $order->shippingAddress;
            $shipping = [
                'name' => $addr->name ?? $addr->label,
                'phone' => $addr->phone,
                'line1' => $addr->line1,
                'line2' => $addr->line2,
                'city' => $addr->city,
                'postal_code' => $addr->postal_code,
                'country' => $addr->country,
            ];
        }

        // Build item details for transparency
        // Provide minimal item details (Midtrans rejects negative price lines; omit discount line)
        $items = [];
        $subtotal = (int) ($summary['subtotal'] ?? 0);
        if ($subtotal > 0) {
            $items[] = [
                'id' => 'items',
                'price' => $subtotal,
                'quantity' => 1,
                'name' => 'Order Items'
            ];
        }
        if (!empty($summary['shipping'])) {
            $items[] = [
                'id' => 'shipping',
                'price' => (int) $summary['shipping'],
                'quantity' => 1,
                'name' => 'Shipping',
            ];
        }
        if (!empty($summary['tax'])) {
            $items[] = [
                'id' => 'tax',
                'price' => (int) $summary['tax'],
                'quantity' => 1,
                'name' => 'Tax',
            ];
        }
        if (!empty($summary['midtrans_fee'])) {
            $items[] = [
                'id' => 'midtrans_fee',
                'price' => (int) $summary['midtrans_fee'],
                'quantity' => 1,
                'name' => 'Payment Fee',
            ];
        }

        $countryCode = $this->normalizeCountryCode($shipping['country'] ?? null);

        $grossAmount = (int) ($summary['grand_total'] ?? ($summary['total'] ?? 0));

        $payload = [
            'transaction_details' => [
                'order_id' => $mtOrderId,
                'gross_amount' => $grossAmount,
            ],
            'credit_card' => [ 'secure' => true ],
            'item_details' => $items,
            'customer_details' => [
                'first_name' => $user?->name,
                'email' => $user?->email,
                'phone' => $shipping['phone'] ?? ($user?->phone ?? null),
                'billing_address' => null,
                'shipping_address' => [
                    'first_name' => $shipping['name'] ?? $user?->name,
                    'phone' => $shipping['phone'] ?? ($user?->phone ?? null),
                    'address' => trim(($shipping['line1'] ?? '').' '.($shipping['line2'] ?? '')),
                    'city' => $shipping['city'] ?? null,
                    'postal_code' => $shipping['postal_code'] ?? null,
                    'country_code' => $countryCode,
                ],
            ],
            'callbacks' => [
                'finish' => rtrim($frontend, '/').'/payment/finish?order_id='.$order->id,
            ],
        ];

        $auth = base64_encode($serverKey.':');
        try {
            $res = $this->http->post('transactions', [
                'headers' => [
                    'Authorization' => 'Basic '.$auth,
                    'Content-Type' => 'application/json',
                    'Accept' => 'application/json',
                ],
                'json' => $payload,
            ]);
            $body = (string) $res->getBody();
            $json = json_decode($body, true);
            return [
                'order_id' => $mtOrderId,
                'token' => $json['token'] ?? null,
                'redirect_url' => $json['redirect_url'] ?? null,
                'debug' => [
                    'http_status' => $res->getStatusCode(),
                    'raw' => strlen($body) > 500 ? substr($body,0,500).'…' : $body,
                    'payload' => [
                        'gross_amount' => $payload['transaction_details']['gross_amount'] ?? null,
                        'item_count' => count($items),
                    ],
                ],
            ];
        } catch (\Throwable $e) {
            return [
                'order_id' => $mtOrderId,
                'token' => null,
                'redirect_url' => null,
                'debug' => [
                    'error' => $e->getMessage(),
                    'payload' => [
                        'gross_amount' => $payload['transaction_details']['gross_amount'] ?? null,
                        'item_count' => count($items),
                    ],
                ],
            ];
        }
    }

    private function normalizeCountryCode(?string $code): string
    {
        $fallback = 'IDN';
        if (empty($code)) {
            return $fallback;
        }

        $normalized = strtoupper(trim($code));
        if (strlen($normalized) === 3) {
            return $normalized;
        }

        if (strlen($normalized) !== 2) {
            return $fallback;
        }

        $map = [
            'ID' => 'IDN',
            'SG' => 'SGP',
            'MY' => 'MYS',
            'TH' => 'THA',
            'VN' => 'VNM',
            'PH' => 'PHL',
            'BN' => 'BRN',
            'KH' => 'KHM',
            'LA' => 'LAO',
            'CN' => 'CHN',
            'JP' => 'JPN',
            'HK' => 'HKG',
            'MO' => 'MAC',
            'US' => 'USA',
            'AU' => 'AUS',
            'NZ' => 'NZL',
            'GB' => 'GBR',
            'DE' => 'DEU',
            'FR' => 'FRA',
            'CA' => 'CAN',
        ];

        return $map[$normalized] ?? $fallback;
    }
}
