<?php

namespace App\Http\Controllers;

use App\Models\Settings;
use App\Models\User;
use App\Services\Audit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

/** Port of app/actions/admin.ts plus the Staff, Settings and Audit pages. Owner only. */
class AdminController extends Controller
{
    public function staff(Request $request)
    {
        abort_unless($request->user()->role === 'OWNER', 403);
        return Inertia::render('Staff/Index', [
            'users' => User::orderBy('role')->get()->map(fn ($u) => [
                'id' => $u->id, 'name' => $u->name, 'username' => $u->username, 'role' => $u->role,
                'mustChangePassword' => (bool) $u->must_change_password,
                'createdAt' => $u->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
            ])->values(),
        ]);
    }

    /** Owner sets a temporary password for the salesperson; they must change it at next login. */
    public function resetSalesPassword(Request $request)
    {
        abort_unless($request->user()->role === 'OWNER', 403);
        $d = $request->validate(['next' => 'required|string|min:10|max:100', 'confirm' => 'required|string']);
        if ($d['next'] !== $d['confirm']) {
            return back()->withErrors(['confirm' => 'Passwords do not match.']);
        }
        $s = User::where('role', 'SALESPERSON')->first();
        if (! $s) {
            return back()->withErrors(['next' => 'No salesperson account found.']);
        }
        $s->update(['password' => $d['next'], 'must_change_password' => true]);
        Audit::log('STAFF_PASSWORD_RESET', $request->user()->id, 'User', (string) $s->id);
        return back()->with('ok', 'Password reset. They must choose a new one at their next login.');
    }

    public function settings(Request $request)
    {
        abort_unless($request->user()->role === 'OWNER', 403);
        $s = Settings::current();
        return Inertia::render('Settings/Index', [
            'settings' => [
                'businessName' => $s->business_name, 'currency' => $s->currency, 'defaultLowStock' => $s->default_low_stock,
                'salesCanAddInventory' => (bool) $s->sales_can_add_inventory,
            ],
        ]);
    }

    public function updateSettings(Request $request)
    {
        abort_unless($request->user()->role === 'OWNER', 403);
        $d = $request->validate([
            'businessName' => 'required|string|max:80',
            'currency' => ['required', 'regex:/^[A-Za-z]{3}$/'],
            'defaultLowStock' => 'required|integer|min:0|max:1000',
        ], ['currency.regex' => 'Use a 3-letter currency code, e.g. INR.']);
        Settings::current()->update([
            'business_name' => trim($d['businessName']), 'currency' => strtoupper($d['currency']), 'default_low_stock' => $d['defaultLowStock'],
        ]);
        Audit::log('SETTINGS_UPDATED', $request->user()->id, 'Settings', '1');
        return back()->with('ok', 'Settings saved.');
    }

    public function audit(Request $request)
    {
        abort_unless($request->user()->role === 'OWNER', 403);
        $action = $request->query('action');
        $q = \App\Models\AuditLog::with('user')->when($action, fn ($x) => $x->where('action', $action));
        $page = max(1, (int) $request->query('page', 1));
        return Inertia::render('Audit/Index', [
            'rows' => (clone $q)->orderByDesc('created_at')->skip(($page - 1) * 30)->take(30)->get()->map(fn ($r) => [
                'id' => $r->id, 'createdAt' => $r->created_at->setTimezone('Asia/Kolkata')->format('j M Y, g:i a'),
                'userName' => $r->user?->name, 'action' => $r->action, 'entity' => $r->entity, 'entityId' => $r->entity_id,
                'metadata' => $r->metadata ? json_encode($r->metadata) : '',
            ])->values(),
            'count' => (clone $q)->count(), 'page' => $page, 'per' => 30,
            'actions' => \App\Models\AuditLog::distinct()->orderBy('action')->pluck('action'),
            'filter' => $action,
        ]);
    }
}
