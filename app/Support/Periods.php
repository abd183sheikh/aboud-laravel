<?php

namespace App\Support;

use Carbon\CarbonImmutable;

/** Port of lib/periods.ts. All boundaries are India (IST) midnights; "to" is exclusive. */
class Periods
{
    public const LABELS = [
        'today' => 'Today', '7d' => 'Last 7 days', 'week' => 'This week', 'month' => 'This month',
        '1m' => '1 month', '3m' => '3 months', '6m' => '6 months', '12m' => '12 months',
    ];

    public static function istStart(CarbonImmutable $d): CarbonImmutable
    {
        return $d->setTimezone('Asia/Kolkata')->startOfDay();
    }

    public static function for(?string $key = null, ?string $from = null, ?string $to = null): object
    {
        $tz = 'Asia/Kolkata';
        $sod = CarbonImmutable::now($tz)->startOfDay();
        $end = $sod->addDay();

        if ($key === 'custom' && $from && $to) {
            try {
                $a = CarbonImmutable::createFromFormat('Y-m-d', $from, $tz)->startOfDay();
                $b = CarbonImmutable::createFromFormat('Y-m-d', $to, $tz)->startOfDay();
                if ($b->gte($a)) {
                    return self::build('custom', 'Custom range', $a, $b->addDay());
                }
            } catch (\Throwable) {
                // fall through to default
            }
        }

        $k = ($key && isset(self::LABELS[$key])) ? $key : '7d';
        $start = $sod;
        if ($k === '7d') {
            $start = $sod->subDays(6);
        } elseif ($k === 'week') {
            $start = $sod->subDays(($sod->dayOfWeekIso - 1));
        } elseif ($k === 'month') {
            $start = $sod->startOfMonth();
        } elseif ($k !== 'today') {
            $start = $sod->subMonths((int) str_replace('m', '', $k));
        }

        return self::build($k, self::LABELS[$k], $start, $end);
    }

    private static function build(string $key, string $label, CarbonImmutable $from, CarbonImmutable $to): object
    {
        $len = $to->getTimestamp() - $from->getTimestamp();
        $prevFrom = $key === 'month' ? $from->subMonth() : $from->subSeconds($len);
        return (object) [
            'key' => $key, 'label' => $label, 'from' => $from, 'to' => $to,
            'prevFrom' => $prevFrom, 'prevTo' => $from,
        ];
    }

    public static function fmtDate(CarbonImmutable $d): string
    {
        return $d->setTimezone('Asia/Kolkata')->format('j M Y');
    }
}
