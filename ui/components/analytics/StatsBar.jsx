export default function StatsBar({label, value, percent}) {

    return (
        <div className="w-full mt-5">
            <div className="flex flex-row justify-between">
                <p>{label}</p>
                <p>{value}</p>
            </div>

            <div
                style={{width: `${percent}%`}}
                className="mt-1 h-2.5 rounded-full bg-chart-1"
            />
        </div>
    );
}