import 'dart:io';

import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:device_info_plus/device_info_plus.dart';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'package:network_info_plus/network_info_plus.dart';
import 'package:permission_handler/permission_handler.dart';

class DeviceContext {
  DeviceContext({
    required this.dispositivo,
    required this.rede,
    required this.ipLocal,
    required this.ipPublico,
    required this.latitude,
    required this.longitude,
  });

  final String dispositivo;
  final String rede;
  final String ipLocal;
  final String? ipPublico;
  final double? latitude;
  final double? longitude;
}

class DeviceContextService {
  static Future<void> pedirPermissoes() async {
    await [
      Permission.locationWhenInUse,
      Permission.notification,
    ].request();
  }

  static Future<DeviceContext> coletar() async {
    final info = NetworkInfo();
    String? wifiName;
    String? wifiIp;
    try {
      wifiName = await info.getWifiName();
      wifiIp = await info.getWifiIP();
    } catch (_) {}

    final connectivity = await Connectivity().checkConnectivity();
    final tipos = connectivity.map((item) => item.name).join(', ');
    final rede = (wifiName != null && wifiName.isNotEmpty && wifiName != '<unknown ssid>')
        ? wifiName.replaceAll('"', '')
        : (tipos.isEmpty ? 'desconhecida' : tipos);

    String? ipPublico;
    try {
      final response = await http
          .get(Uri.parse('https://api.ipify.org'))
          .timeout(const Duration(seconds: 8));
      if (response.statusCode == 200) {
        ipPublico = response.body.trim();
      }
    } catch (_) {}

    double? latitude;
    double? longitude;
    try {
      final enabled = await Geolocator.isLocationServiceEnabled();
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (enabled &&
          permission != LocationPermission.denied &&
          permission != LocationPermission.deniedForever) {
        final position = await Geolocator.getCurrentPosition(
          locationSettings: const LocationSettings(
            accuracy: LocationAccuracy.medium,
            timeLimit: Duration(seconds: 8),
          ),
        );
        latitude = position.latitude;
        longitude = position.longitude;
      }
    } catch (_) {}

    return DeviceContext(
      dispositivo: await _nomeDispositivo(),
      rede: rede,
      ipLocal: wifiIp ?? 'indisponível',
      ipPublico: ipPublico,
      latitude: latitude,
      longitude: longitude,
    );
  }

  static Future<String> _nomeDispositivo() async {
    final plugin = DeviceInfoPlugin();
    try {
      if (Platform.isAndroid) {
        final android = await plugin.androidInfo;
        return '${android.manufacturer} ${android.model}';
      }
      if (Platform.isIOS) {
        final ios = await plugin.iosInfo;
        return ios.utsname.machine;
      }
    } catch (_) {}
    return Platform.operatingSystem;
  }
}
