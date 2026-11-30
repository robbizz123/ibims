// CountBars.jsx: a small bar chart made of plain HTML. Each line shows a label, a bar
// whose length is the share of the total, and the count with its percentage.

export default function CountBars({ title, counts, total }) { // title = the heading; counts = { label: number }; total = the sum
    const entries = Object.entries(counts); // turn { Female: 3, Male: 2 } into [["Female", 3], ["Male", 2]]

    return ( // what the component draws
        <div className="section-card">
            {/* the block's heading */}
            <h3>{title}</h3>
            {/* one line per label */}
            {entries.map(([label, count]) => {
                const percent = total > 0 ? Math.round((count * 100) / total) : 0; // the share, rounded; 0 when there is no data
                return (
                    <div className="bar-row" key={label}>
                        {/* the label on the left */}
                        <span className="bar-label">{label}</span>
                        {/* the grey track with the navy fill; aria-hidden because the numbers on the right say the same */}
                        <div className="bar-track" aria-hidden="true">
                            <div className="bar-fill" style={{ width: `${percent}%` }} />
                        </div>
                        {/* the count and percentage on the right */}
                        <span className="bar-count">
              {count} ({percent}%)
            </span>
                    </div>
                );
            })}
        </div>
    ); // end of the return
} // end of CountBars