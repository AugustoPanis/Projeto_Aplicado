import 'dart:io';
import 'dart:math';
import 'dart:typed_data';

import 'package:http/http.dart' as http;

class PingResult {
  PingResult({
    required this.mediaMs,
    required this.perdaPercentual,
    required this.saida,
  });

  final double? mediaMs;
  final double? perdaPercentual;
  final String saida;
}

class TraceHop {
  TraceHop({required this.ttl, required this.linha});
  final int ttl;
  final String linha;
}

class SpeedResult {
  SpeedResult({required this.mbps, required this.bytes, required this.ms});
  final double mbps;
  final int bytes;
  final int ms;
}

class NetworkProbeService {
  static const _alvo = '1.1.1.1';

  static Future<PingResult> ping() async {
    final args = Platform.isWindows
        ? ['-n', '4', _alvo]
        : ['-c', '4', '-W', '2', _alvo];
    final result = await _run(Platform.isWindows ? 'ping' : 'ping', args);
    final texto = '${result.stdout}\n${result.stderr}'.trim();
    return PingResult(
      mediaMs: _mediaPing(texto),
      perdaPercentual: _perda(texto),
      saida: texto.isEmpty ? 'ping indisponível neste aparelho' : texto,
    );
  }

  static Future<List<TraceHop>> traceroute({int saltos = 8}) async {
    if (Platform.isWindows) {
      final result = await _run('tracert', ['-d', '-h', '$saltos', '-w', '1000', _alvo]);
      final linhas = '${result.stdout}'.split(RegExp(r'\r?\n')).where((l) => l.trim().isNotEmpty).toList();
      if (linhas.isEmpty) {
        return [TraceHop(ttl: 0, linha: 'tracert indisponível')];
      }
      return [
        for (var i = 0; i < linhas.length; i++) TraceHop(ttl: i, linha: linhas[i].trim()),
      ];
    }

    final hops = <TraceHop>[];
    for (var ttl = 1; ttl <= saltos; ttl++) {
      final result = await _run('ping', ['-c', '1', '-W', '1', '-t', '$ttl', _alvo]);
      final texto = '${result.stdout} ${result.stderr}'.replaceAll(RegExp(r'\s+'), ' ').trim();
      final linha = texto.isEmpty ? 'sem resposta' : texto;
      hops.add(TraceHop(ttl: ttl, linha: 'TTL $ttl: $linha'));
      if (texto.contains('bytes from') || texto.contains('1 received')) {
        break;
      }
    }
    if (hops.isEmpty) {
      hops.add(TraceHop(ttl: 0, linha: 'traceroute indisponível neste aparelho'));
    }
    return hops;
  }

  static Future<SpeedResult> download() async {
    const url = 'https://speed.cloudflare.com/__down?bytes=5000000';
    final watch = Stopwatch()..start();
    final response = await http.get(Uri.parse(url)).timeout(const Duration(seconds: 40));
    watch.stop();
    if (response.statusCode != 200) {
      throw Exception('Download falhou (${response.statusCode}).');
    }
    return _mbps(response.bodyBytes.length, watch.elapsedMilliseconds);
  }

  static Future<SpeedResult> upload() async {
    final bytes = Uint8List.fromList(List<int>.generate(1000000, (i) => i % 256));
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
    final media = RegExp(r'(?:Average|M[eé]dia)\s*=\s*(\d+(?:[.,]\d+)?)\s*ms', caseSensitive: false)
        .firstMatch(texto);
    if (media != null) return double.tryParse(media.group(1)!.replaceAll(',', '.'));
    final rtt = RegExp(r'=\s*([\d.]+)/([\d.]+)/').firstMatch(texto);
    if (rtt != null) return double.tryParse(rtt.group(2)!);
    final time = RegExp(r'time[=<]([\d.]+)\s*ms', caseSensitive: false).firstMatch(texto);
    if (time != null) return double.tryParse(time.group(1)!);
    return null;
  }

  static double? _perda(String texto) {
    final windows = RegExp(r'\((\d+)%\s*(?:loss|perda)', caseSensitive: false).firstMatch(texto);
    if (windows != null) return double.tryParse(windows.group(1)!);
    final unix = RegExp(r'([\d.]+)%\s*packet loss', caseSensitive: false).firstMatch(texto);
    if (unix != null) return double.tryParse(unix.group(1)!);
    return null;
  }
}
