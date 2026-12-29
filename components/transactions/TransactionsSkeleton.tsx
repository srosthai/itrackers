export function TransactionsSkeleton() {
    return (
        <div className="space-y-4 lg:space-y-6 animate-pulse" aria-hidden="true">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 lg:gap-4">
                {[0, 1, 2, 3].map((i) => <div key={i} className="h-24 rounded-2xl bg-surface" />)}
            </div>
            <div className="h-96 rounded-2xl bg-surface" />
        </div>
    );
}
