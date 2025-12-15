export default function Table({ headers, children }) {
    return (
        <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
                <thead>
                    <tr className="border-b border-dark-700 bg-dark-900">
                        {headers.map((header, index) => (
                            <th key={index} className="p-4 font-semibold text-slate-400 text-sm">
                                {header}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="divide-y divide-dark-700">
                    {children}
                </tbody>
            </table>
        </div>
    );
}
