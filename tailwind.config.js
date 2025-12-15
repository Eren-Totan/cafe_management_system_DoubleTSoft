/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: "#D4AF37", // Gold
                primaryDark: "#B4941F",
                secondary: "#94a3b8",
                accent: "#F59E0B",
                danger: "#ef4444",
                success: "#22c55e",
                dark: {
                    900: "#0f0f0f", // Main Background
                    800: "#18181b", // Secondary Background
                    700: "#27272a", // Surface
                    600: "#3f3f46"  // Border
                }
            }
        },
    },
    plugins: [],
}
