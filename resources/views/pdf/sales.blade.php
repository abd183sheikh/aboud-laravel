<!doctype html>
<html><head><meta charset="utf-8">
<style>
  @page { margin: 36px; }
  body { font-family: 'DejaVu Sans', sans-serif; color: #1A1A1A; font-size: 8px; }
  h1 { font-size: 20px; margin: 0; }
  .muted { color: #6B6B6B; }
  .rule { border-top: 1.5px solid #9A7B2F; margin: 10px 0 8px; }
  .boxes { width: 100%; border-collapse: separate; border-spacing: 8px 0; margin: 0 -8px; }
  .boxes td { border: 0.7px solid #CFC6AE; border-radius: 4px; padding: 6px; width: 14%; }
  .boxes .l { font-size: 7.5px; color: #6B6B6B; }
  .boxes .v { font-size: 10.5px; font-weight: bold; margin-top: 4px; }
  table.sales { width: 100%; border-collapse: collapse; margin-top: 14px; }
  table.sales th { background: #1A1A1A; color: #E6C779; font-size: 8px; text-align: left; padding: 5px 4px; }
  table.sales td { padding: 4px; vertical-align: top; font-size: 8px; }
  table.sales tr:nth-child(even) td { background: #F6F3EA; }
  .r { text-align: right; } .b { font-weight: bold; }
  tr { page-break-inside: avoid; }
</style></head>
<body>
  <h1>{{ $d['business'] }}</h1>
  <div class="muted" style="font-size:10.5px">Sales report · {{ $d['rangeLabel'] }}</div>
  <div class="muted" style="font-size:10.5px">Generated {{ $d['generated'] }}</div>
  <div class="rule"></div>
  <div class="muted" style="font-size:8.5px">Filters applied: {{ collect($d['filters'])->map(fn ($f) => $f[0].': '.$f[1])->implode('   ·   ') }}</div>

  <table class="boxes"><tr>
    <td><div class="l">Sales</div><div class="v">{{ count($d['sales']) }}</div></td>
    <td><div class="l">Bottles sold</div><div class="v">{{ $t['units'] }}</div></td>
    <td><div class="l">Revenue</div><div class="v">{{ \App\Services\SalesPdf::money($t['rev']) }}</div></td>
    <td><div class="l">Cash received</div><div class="v">{{ \App\Services\SalesPdf::money($t['cash']) }}</div></td>
    <td><div class="l">Online received</div><div class="v">{{ \App\Services\SalesPdf::money($t['online']) }}</div></td>
    <td><div class="l">Store revenue</div><div class="v">{{ \App\Services\SalesPdf::money($t['store']) }}</div></td>
    <td><div class="l">Website revenue</div><div class="v">{{ \App\Services\SalesPdf::money($t['web']) }}</div></td>
  </tr></table>

  @if (count($d['sales']) === 0)
    <p class="muted" style="font-size:12px;margin-top:20px">No sales match these filters.</p>
  @else
  <table class="sales">
    <thead><tr>
      <th style="width:6%">Sale</th><th style="width:11%">Date</th><th style="width:31%">Items</th><th class="r" style="width:9%">Total</th>
      <th style="width:12%">Payment</th><th style="width:6%">Channel</th><th style="width:7%">By</th><th style="width:9%">Customer</th><th style="width:9%">Description</th>
    </tr></thead>
    <tbody>
    @foreach ($d['sales'] as $s)
      <tr>
        <td>#{{ $s['receiptNo'] }}</td>
        <td>{{ $s['createdAt'] }}</td>
        <td>@foreach ($s['items'] as $i){{ $i['quantity'] }} × {{ $i['productName'] }} {{ $i['size'] }} @ {{ \App\Services\SalesPdf::money($i['unitPrice']) }}<br>@endforeach</td>
        <td class="r b">{{ \App\Services\SalesPdf::money($s['total']) }}@if (!empty($s['returned']))<br>−{{ \App\Services\SalesPdf::money($s['returned']) }} returned @endif</td>
        <td>@if ($s['paymentMethod'] === 'PARTIAL')Partial<br>Cash {{ \App\Services\SalesPdf::money($s['cashAmount']) }}<br>Online {{ \App\Services\SalesPdf::money($s['onlineAmount']) }} @elseif ($s['paymentMethod'] === 'ONLINE')Online @else Cash @endif</td>
        <td>{{ $s['channel'] === 'STORE' ? 'Store' : 'Website' }}</td>
        <td>{{ $s['userName'] }}</td>
        <td>{{ $s['customerName'] ?? '' }}</td>
        <td>{{ $s['note'] ?? '' }}</td>
      </tr>
    @endforeach
    </tbody>
  </table>
  @endif
</body></html>
