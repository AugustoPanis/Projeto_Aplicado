/// Emulador Android enxerga o PC como 10.0.2.2.
/// No celular físico, troque pelo IP da máquina onde o backend está rodando.
const String kApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://localhost:3000',
);
