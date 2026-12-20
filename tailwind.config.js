/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                christmas: {
                    red: '#e11d2e',
                    deep: '#8f0d1a',
                    green: '#14a44d',
                    pine: '#0d5c2e',
                    gold: '#ffc83d',
                    cream: '#fff6e0',
                    night: '#0b1d2e',
                }
            },
            fontFamily: {
                display: ['"Mountains of Christmas"', 'cursive'],
                sans: ['Fredoka', 'system-ui', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
