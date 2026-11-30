<?php

namespace App\Services;

use Barryvdh\DomPDF\Facade\Pdf;

/** Port of lib/salesPdf.ts (same layout, rendered from a Blade template with DejaVu Sans). */
class SalesPdf
{
    public static function render(array $d): string
    {
        $t = ['rev' => 0, 'units' => 0, 'cash' => 0, 'online' => 0, 'store' => 0, 'web' => 0];
        foreach ($d['sales'] as $s) {
            $t['rev'] += $s['total'];
            $t['units'] += array_sum(array_column($s['items'], 'quantity'));
            $t['cash'] += $s['paymentMethod'] === 'CASH' ? $s['total'] : ($s['paymentMethod'] === 'PARTIAL' ? $s['cashAmount'] : 0);
            $t['online'] += $s['paymentMethod'] === 'ONLINE' ? $s['total'] : ($s['paymentMethod'] === 'PARTIAL' ? $s['onlineAmount'] : 0);
            if ($s['channel'] === 'STORE') { $t['store'] += $s['total']; } else { $t['web'] += $s['total']; }
        }
        return Pdf::loadView('pdf.sales', ['d' => $d, 't' => $t])
            ->setPaper('a4', 'landscape')->output();
    }

    public static function money(float $n): string
    {
        return '₹'.number_format($n, 2, '.', ',');
    }
}
