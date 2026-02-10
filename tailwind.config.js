module.exports = {
  content: ['./src/**/*.{html,ts}'],
  theme: {
    extend: {
      colors: {
        industrial: {
          50: '#f3f5f7',
          100: '#dbe1e6',
          200: '#b8c4cd',
          500: '#456277',
          700: '#1d3140',
          900: '#101a23'
        }
      },
      boxShadow: {
        panel: '0 8px 18px rgba(0,0,0,0.25)'
      }
    }
  },
  plugins: []
};
