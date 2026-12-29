export default function DashMySiteLogo({
                                           className = "text-4xl",
                                           compact = false
                                       }) {
    return (
        <span className={`font-bold tracking-tight text-zinc-50 ${className}`}>
            {compact ? "d" : "dashmy"}
            <span className="text-violet-400">
                {compact ? "." : "site."}
            </span>
        </span>
    );
}