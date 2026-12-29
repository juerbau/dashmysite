export default function DashMySiteClaim({ stacked = false }) {
    return (
        <>
            Know your site.{" "}
            <span className={stacked
                ? "block text-violet-400"
                : "text-violet-400"}
            >
                Not your visitors.
            </span>
        </>
    );
}