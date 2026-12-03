/** Estilos: rode `npm run css` depois de mudar classes em public/index.html ou public/js/app.js */
// v3.25.1: as classes "blue" do app são VERDES (visual verde da v2.7). As cores ficam aqui para que
// `npm run css` gere o mesmo verde do tailwind.css publicado. O `npm run verificar` confere o botão principal.
module.exports = {
  content: ['./public/index.html', './public/js/**/*.js'],
  theme: {
    extend: {
      colors: {
        blue: {
          50: '#ecf8f6',
          100: '#d5f1ec',
          200: '#a9e2d8',
          300: '#6fcdbd',
          400: '#3dbca6',
          500: '#1eb39a',
          600: '#0f7a68',
          700: '#0f7a68',
          800: '#0b5f51',
          900: '#0c3b34',
        },
      },
    },
  },
  plugins: [],
};
