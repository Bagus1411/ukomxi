<?php

namespace App\Support;

class Regions
{
    /**
     * List of Indonesian provinces (subset for demo; extend as needed)
     */
    public static function provinces(): array
    {
        return [
            'Aceh',
            'Sumatera Utara',
            'DKI Jakarta',
            'Jawa Barat',
            'Jawa Tengah',
            'DI Yogyakarta',
            'Jawa Timur',
            'Bali',
        ];
    }

    /**
     * Mapping province => cities (subset). Use kabupaten/kota names.
     */
    public static function citiesByProvince(): array
    {
        return [
            'Aceh' => [ 'Kota Banda Aceh', 'Kota Sabang', 'Kabupaten Aceh Besar' ],
            'Sumatera Utara' => [ 'Kota Medan', 'Kota Binjai', 'Kabupaten Deli Serdang' ],
            'DKI Jakarta' => [ 'Jakarta Pusat', 'Jakarta Barat', 'Jakarta Timur', 'Jakarta Selatan', 'Jakarta Utara' ],
            'Jawa Barat' => [ 'Kota Bandung', 'Kota Bogor', 'Kota Bekasi', 'Kabupaten Bekasi', 'Kota Cimahi' ],
            'Jawa Tengah' => [ 'Kota Semarang', 'Kota Surakarta', 'Kota Tegal', 'Kota Salatiga' ],
            'DI Yogyakarta' => [ 'Kota Yogyakarta', 'Kabupaten Sleman', 'Kabupaten Bantul' ],
            'Jawa Timur' => [ 'Kota Surabaya', 'Kabupaten Sidoarjo', 'Kota Malang', 'Kabupaten Gresik', 'Kota Kediri', 'Kota Madiun' ],
            'Bali' => [ 'Kota Denpasar', 'Kabupaten Badung', 'Kabupaten Gianyar' ],
        ];
    }

    public static function cities(string $province): array
    {
        $all = static::citiesByProvince();
        return $all[$province] ?? [];
    }

    public static function exists(string $province, string $city): bool
    {
        return in_array($city, static::cities($province), true);
    }
}
