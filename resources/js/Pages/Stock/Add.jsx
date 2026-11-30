import StaffLayout from '../../Layouts/StaffLayout';
import { StockForm } from '../../Components/StockForm';
import { NewItems } from '../../Components/NewItems';

/** Salesperson stock page. Shown only while the owner's switch is on (checked on the server too). */
export default function AddStockStaff({ brands, products }) {
    return (
        <StaffLayout canAdd>
            <div className="max-w-3xl space-y-6">
                <h1 className="font-serif text-4xl">Add stock</h1>
                <section className="rounded-lg border border-line bg-card p-6">
                    <StockForm brands={brands} products={products} postUrl="/stock/add" />
                </section>
                <NewItems brands={brands} />
            </div>
        </StaffLayout>
    );
}
