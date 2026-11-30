import 'dart:convert';

import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../services/api_service.dart';
import '../services/device_context_service.dart';
import '../services/network_probe_service.dart';
import 'auth_controller.dart';

class NetworkTestController extends GetxController {
  final isTesting = false.obs;
  final ping = '0 ms'.obs;
  final download = '0.0 Mbps'.obs;
  final upload = '0.0 Mbps'.obs;
  final latencia = '0 ms'.obs;
  final tracerouteStatus = 'Aguardando...'.obs;
  final redeLabel = 'Coletando rede...'.obs;
  final history = <Map<String, String>>[].obs;
  final etapa = ''.obs;

  static const _historyKey = 'historico_testes';

  @override
  void onInit() {
    super.onInit();
    carregarHistorico();
    atualizarRede();
  }

  Future<void> atualizarRede() async {
    final ctx = await DeviceContextService.coletar();
    final publico = ctx.ipPublico ?? 'sem IP público';
    redeLabel.value = '${ctx.rede} · ${ctx.ipLocal} · $publico';
  }

  Future<void> carregarHistorico() async {
    final prefs = await SharedPreferences.getInstance();
    final raw = prefs.getString(_historyKey);
    if (raw == null || raw.isEmpty) return;
    final decoded = jsonDecode(raw);
    if (decoded is! List) return;
    history.assignAll(
      decoded.whereType<Map>().map(
            (item) => item.map((key, value) => MapEntry(key.toString(), value.toString())),
          ),
    );
  }

  Future<void> runTests() async {
    if (isTesting.value) return;
    final auth = Get.find<AuthController>();
    final tokenApp = auth.tokenApp;
    if (tokenApp == null || tokenApp.isEmpty) {
      tracerouteStatus.value =
          'Cliente sem token do app. Cadastre o cliente no painel para gerar o tokenApp.';
      return;
    }

    isTesting.value = true;
    ping.value = '--';
    download.value = '--';
    upload.value = '--';
    latencia.value = '--';
    tracerouteStatus.value = 'Coletando rede e localização...';

    String status = 'concluido';
    String? erro;
    DeviceContext? ctx;
    PingResult? pingResult;
    List<TraceHop> hops = [];
    SpeedResult? down;
    SpeedResult? up;

    try {
      ctx = await DeviceContextService.coletar();
      redeLabel.value =
          '${ctx.rede} · ${ctx.ipLocal} · ${ctx.ipPublico ?? 'sem IP público'}';

      etapa.value = 'Ping';
      tracerouteStatus.value = 'Medindo ping...';
      pingResult = await NetworkProbeService.ping();
      final media = pingResult.mediaMs;
      ping.value = media == null ? 'falhou' : '${media.toStringAsFixed(0)} ms';
      latencia.value = ping.value;

      etapa.value = 'Traceroute';
      tracerouteStatus.value = 'Traçando rota...';
      hops = await NetworkProbeService.traceroute();
      tracerouteStatus.value = hops.isEmpty ? 'Sem saltos' : '${hops.length} saltos';

      etapa.value = 'Download';
      tracerouteStatus.value = 'Medindo download...';
      down = await NetworkProbeService.download();
      download.value = '${down.mbps.toStringAsFixed(1)} Mbps';

      etapa.value = 'Upload';
      tracerouteStatus.value = 'Medindo upload...';
      up = await NetworkProbeService.upload();
      upload.value = '${up.mbps.toStringAsFixed(1)} Mbps';
      tracerouteStatus.value = hops.isEmpty
          ? 'Concluído'
          : 'Concluído (${hops.length} saltos)';
    } catch (error) {
      status = 'falha';
      erro = error.toString();
      tracerouteStatus.value = 'Falha: $erro';
    }

    try {
      etapa.value = 'Envio';
      await ApiService.criarTeste(
        tokenApp: tokenApp,
        body: {
          'tipo': 'speedtest',
          'status': status,
          'download': down?.mbps,
          'upload': up?.mbps,
          'latencia': pingResult?.mediaMs,
          'perdaPacotes': pingResult?.perdaPercentual,
          'servidor': '1.1.1.1 / speed.cloudflare.com',
          'ipPublico': ctx?.ipPublico,
          'dispositivo': ctx?.dispositivo,
          'detalhes': {
            'rede': ctx?.rede,
            'ipLocal': ctx?.ipLocal,
            'latitude': ctx?.latitude,
            'longitude': ctx?.longitude,
            'ping': pingResult?.saida,
            'traceroute': hops.map((hop) => hop.linha).toList(),
            'downloadBytes': down?.bytes,
            'uploadBytes': up?.bytes,
            'erro': erro,
          },
        },
      );

      history.insert(0, {
        'data': DateTime.now().toString().substring(0, 16),
        'ping': ping.value,
        'down': download.value,
        'up': upload.value,
      });
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_historyKey, jsonEncode(history));
      if (status == 'concluido') {
        tracerouteStatus.value = 'Enviado ao servidor. ${tracerouteStatus.value}';
      }
    } on ApiException catch (error) {
      tracerouteStatus.value = 'Teste local ok, envio falhou: ${error.message}';
    } catch (error) {
      tracerouteStatus.value = 'Teste local ok, envio falhou: $error';
    } finally {
      etapa.value = '';
      isTesting.value = false;
    }
  }
}
