export default function Card({ children, className, title }) {
    return (
        <div className={`bg-dark-800 rounded-xl shadow-sm border border-dark-700 p-6 ${className || ''}`}>
            {title && <h3 className="text-lg font-semibold mb-4 text-white">{title}</h3>}
            {children}
        </div>
    );
}
