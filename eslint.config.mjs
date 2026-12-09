import nextVitals from 'eslint-config-next/core-web-vitals';

const config = [
  ...nextVitals,
  {
    rules: {
      // These opinions are stricter in eslint-config-next 16. The app hydrates
      // persisted state in mount effects and uses animation refs, which these
      // rules flag by design. Keep them visible without failing CI.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
    },
  },
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'out/**',
      'build/**',
      '.impeccable/**',
      '.kombai/**',
      'public/**',
    ],
  },
];

export default config;
