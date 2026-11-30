import { usePage } from '@inertiajs/react';
import OwnerLayout from '../../Layouts/OwnerLayout';
import StaffLayout from '../../Layouts/StaffLayout';
import { Pos } from '../../Components/Pos';

/** Used by both the owner (/sales/new) and the salesperson (/new-sale). Only the layout and post URL differ. */
export default function NewSale({ products, currency, done, postUrl }) {
    const props = usePage().props;
    const { auth } = props;
    const isOwner = auth?.user?.role === 'OWNER';
    const body = (
        <div className="space-y-6">
            <h1 className="font-serif text-4xl">{isOwner ? 'Record a sale' : 'New sale'}</h1>
            {done === 'stock' && <p role="status" className="rounded-md border border-emerald-900 bg-emerald-950/40 px-3 py-2 text-sm text-emerald-400">Stock added successfully.</p>}
            <Pos products={products} currency={currency} postUrl={postUrl} />
        </div>
    );
    return isOwner ? <OwnerLayout>{body}</OwnerLayout> : <StaffLayout canAdd={!!props.canAdd}>{body}</StaffLayout>;
}
