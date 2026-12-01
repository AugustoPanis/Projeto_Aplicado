import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

import 'package:flutter_netdiag_plus/flutter_netdiag_plus.dart' as netdiag;
import 'package:http/http.dart' as http;

class ProbeTarget {
  const ProbeTarget({
    required this.id,
    required this.label,
    required this.host,
  });

  final String id;
  final String label;
  final String host;
}

class PingResult {
  PingResult({
    required this.mediaMs,
    required this.perdaPercentual,
    required this.saida,
    this.metodo = 'icmp',
  });

  final double? mediaMs;
  final double? perdaPercentual;
  final String saida;
  final String metodo;

  Map<String, dynamic> toJson() => {
    'mediaMs': mediaMs,
    'perdaPacotes': perdaPercentual,
    'saida': saida,
    'metodo': metodo,
  };
}

class TraceHop {
  TraceHop({
    required this.ttl,
    required this.linha,
    this.endereco,
    this.rttMs,
    this.destino = false,
  });

  final int ttl;
  final String linha;
  final String? endereco;
  final double? rttMs;
  final bool destino;

  Map<String, dynamic> toJson() => {
    'ttl': ttl,
    'linha': linha,
    'endereco': endereco,
    'rttMs': rttMs,
    'destino': destino,
  };
}

class SpeedResult {
  SpeedResult({required this.mbps, required this.bytes, required this.ms});
  final double mbps;
  final int bytes;
  final int ms;
}

class ServiceProbeResult {
  ServiceProbeResult({
    required this.target,
    required this.hops,
    this.ping,
    this.erroPing,
    this.erroTraceroute,
  });

  final ProbeTarget target;
  final PingResult? ping;
  final List<TraceHop> hops;
  final String? erroPing;
  final String? erroTraceroute;

  Map<String, dynamic> toJson() => {
    'id': target.id,
    'servico': target.label,
    'host': target.host,
    'ping': ping?.toJson(),
    'traceroute': hops.map((hop) => hop.toJson()).toList(),
    'erroPing': erroPing,
    'erroTraceroute': erroTraceroute,
  };
}

class NetworkProbeService {
  static const targets = [
    ProbeTarget(id: 'google', label: 'Google DNS', host: '8.8.8.8'),
    ProbeTarget(id: 'cloudflare', label: 'Cloudflare', host: '1.1.1.1'),
    ProbeTarget(id: 'youtube', label: 'YouTube', host: 'www.youtube.com'),
  ];

  static Future<PingResult> ping({String target = '1.1.1.1'}) async {
    if (Platform.isIOS) return _pingTcp(target);

    final args = Platform.isWindows
        ? ['-n', '3', '-w', '1000', target]
        : ['-c', '3', '-W', '1', target];
    final result = await _run(Platform.isWindows ? 'ping' : 'ping', args);
    final texto = '${result.stdout}\n${result.stderr}'.trim();
    return PingResult(
      mediaMs: _mediaPing(texto),
      perdaPercentual: _perda(texto),
      saida: texto.isEmpty ? 'ping indisponível neste aparelho' : texto,
    );
  }

  static Future<List<TraceHop>> traceroute({
    String target = '1.1.1.1',
    int saltos = 5,
  }) async {
    if (Platform.isWindows) {
      final result = await _run('tracert', [
        '-d',
        '-h',
        '$saltos',
        '-w',
        '800',
        target,
      ]);
      final linhas = '${result.stdout}'
          .split(RegExp(r'\r?\n'))
          .where((l) => l.trim().isNotEmpty)
          .toList();
      if (linhas.isEmpty) {
        return [TraceHop(ttl: 0, linha: 'tracert indisponível')];
      }
      return [
        for (var i = 0; i < linhas.length; i++)
          TraceHop(ttl: i, linha: linhas[i].trim()),
      ];
    }

    if (Platform.isIOS) {
      final result = await netdiag
          .createTraceroute()
          .trace(
            target,
            maxHops: saltos,
            perHopTimeout: const Duration(milliseconds: 800),
          )
          .timeout(const Duration(seconds: 8));
      return result.hops
          .map(
            (hop) => TraceHop(
              ttl: hop.ttl,
              endereco: hop.address,
              rttMs: hop.rttMs,
              destino: hop.isDestination,
              linha: hop.address == null
                  ? 'TTL ${hop.ttl}: sem resposta'
                  : 'TTL ${hop.ttl}: ${hop.address}${hop.rttMs == null ? '' : ' (${hop.rttMs!.toStringAsFixed(1)} ms)'}',
            ),
          )
          .toList();
    }

    final hops = <TraceHop>[];
    for (var ttl = 1; ttl <= saltos; ttl++) {
      final result = await _run('ping', [
        '-c',
        '1',
        '-W',
        '1',
        '-t',
        '$ttl',
        target,
      ]);
      final texto = '${result.stdout} ${result.stderr}'
          .replaceAll(RegExp(r'\s+'), ' ')
          .trim();
      final linha = texto.isEmpty ? 'sem resposta' : texto;
      hops.add(TraceHop(ttl: ttl, linha: 'TTL $ttl: $linha'));
      if (texto.contains('bytes from') || texto.contains('1 received')) {
        break;
      }
    }
    if (hops.isEmpty) {
      hops.add(
        TraceHop(ttl: 0, linha: 'traceroute indisponível neste aparelho'),
      );
    }
    return hops;
  }

  static Future<ServiceProbeResult> testarDestino(ProbeTarget target) async {
    PingResult? pingResult;
    String? erroPing;
    List<TraceHop> hops = [];
    String? erroTraceroute;

    try {
      pingResult = await ping(target: target.host);
      if (pingResult.mediaMs == null) {
        erroPing = 'Sem resposta de ping para ${target.host}.';
      }
    } catch (error) {
      erroPing = error.toString();
    }

    try {
      hops = await traceroute(target: target.host);
      if (hops.isEmpty) {
        erroTraceroute = 'Nenhum salto retornado para ${target.host}.';
      }
    } catch (error) {
      erroTraceroute = error.toString();
    }

    return ServiceProbeResult(
      target: target,
      ping: pingResult,
      hops: hops,
      erroPing: erroPing,
      erroTraceroute: erroTraceroute,
    );
  }

  static Future<PingResult> _pingTcp(String host) async {
    const tentativas = 3;
    const timeout = Duration(seconds: 2);
    final amostras = <double>[];
    final erros = <String>[];

    for (var i = 0; i < tentativas; i++) {
      final watch = Stopwatch()..start();
      try {
        final socket = await Socket.connect(host, 443, timeout: timeout);
        watch.stop();
        socket.destroy();
        amostras.add(watch.elapsedMicroseconds / 1000);
      } catch (error) {
        watch.stop();
        erros.add(error.toString());
      }
    }

    final media = amostras.isEmpty
        ? null
        : amostras.reduce((a, b) => a + b) / amostras.length;
    final perda = ((tentativas - amostras.length) / tentativas) * 100;
    final saida = amostras.isEmpty
        ? 'TCP 443 sem resposta após $tentativas tentativas: ${erros.join('; ')}'
        : 'TCP 443: ${amostras.length}/$tentativas respostas; '
              'RTT médio ${media!.toStringAsFixed(1)} ms'
              '${erros.isEmpty ? '' : '; falhas: ${erros.join('; ')}'}';

    return PingResult(
      mediaMs: media,
      perdaPercentual: perda,
      saida: saida,
      metodo: 'tcp_connect_443',
    );
  }

  static Future<SpeedResult> download() async {
    const url = 'https://speed.cloudflare.com/__down?bytes=5000000';
    final watch = Stopwatch()..start();
    final response = await http
        .get(Uri.parse(url))
        .timeout(const Duration(seconds: 40));
    watch.stop();
    if (response.statusCode != 200) {
      throw Exception('Download falhou (${response.statusCode}).');
    }
    return _mbps(response.bodyBytes.length, watch.elapsedMilliseconds);
  }

  static Future<SpeedResult> upload() async {
    final bytes = Uint8List.fromList(
      List<int>.generate(1000000, (i) => i % 256),
    );
    final watch = Stopwatch()..start();
    final response = await http
        .post(
          Uri.parse('https://speed.cloudflare.com/__up'),
          headers: {'Content-Type': 'application/octet-stream'},
          body: bytes,
        )
        .timeout(const Duration(seconds: 40));
    watch.stop();
    if (response.statusCode >= 400) {
      throw Exception('Upload falhou (${response.statusCode}).');
    }
    return _mbps(bytes.length, watch.elapsedMilliseconds);
  }

  static SpeedResult _mbps(int bytes, int ms) {
    final seconds = max(ms, 1) / 1000;
    final mbps = (bytes * 8) / seconds / 1000000;
    return SpeedResult(mbps: mbps, bytes: bytes, ms: ms);
  }

  static Future<ProcessResult> _run(String cmd, List<String> args) async {
    try {
      return await Process.run(cmd, args).timeout(const Duration(seconds: 25));
    } catch (error) {
      return ProcessResult(0, 1, '', error.toString());
    }
  }

  static double? _mediaPing(String texto) {
    final media = RegExp(
      r'(?:Average|M[eé]dia)\s*=\s*(\d+(?:[.,]\d+)?)\s*ms',
      caseSensitive: false,
    ).firstMatch(texto);
    if (media != null) {
      return double.tryParse(media.group(1)!.replaceAll(',', '.'));
    }
    final rtt = RegExp(r'=\s*([\d.]+)/([\d.]+)/').firstMatch(texto);
    if (rtt != null) {
      return double.tryParse(rtt.group(2)!);
    }
    final time = RegExp(
      r'time[=<]([\d.]+)\s*ms',
      caseSensitive: false,
    ).firstMatch(texto);
    if (time != null) {
      return double.tryParse(time.group(1)!);
    }
    return null;
  }

  static double? _perda(String texto) {
    final windows = RegExp(
      r'\((\d+)%\s*(?:loss|perda)',
      caseSensitive: false,
    ).firstMatch(texto);
    if (windows != null) return double.tryParse(windows.group(1)!);
    final unix = RegExp(
      r'([\d.]+)%\s*packet loss',
      caseSensitive: false,
    ).firstMatch(texto);
    if (unix != null) return double.tryParse(unix.group(1)!);
    return null;
  }

}
