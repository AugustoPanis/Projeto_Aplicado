import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:parking_spot/controllers/auth_controller.dart';
import 'package:parking_spot/main.dart';
import 'package:parking_spot/services/network_probe_service.dart';

void main() {
  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    Get.testMode = true;
    Get.put(AuthController());
  });

  tearDown(Get.reset);

  testWidgets('login button label has readable foreground color', (
    tester,
  ) async {
    await tester.pumpWidget(const MyApp());
    await tester.pump();

    final label = tester.widget<Text>(find.text('ENTRAR'));
    expect(label.style?.color, Colors.white);
    expect(tester.takeException(), isNull);
  });

  test('probe results serialize the service and route details', () {
    expect(NetworkProbeService.targets, hasLength(3));

    const target = ProbeTarget(
      id: 'google',
      label: 'Google DNS',
      host: '8.8.8.8',
    );
    final result = ServiceProbeResult(
      target: target,
      ping: PingResult(mediaMs: 12.5, perdaPercentual: 0, saida: '4 respostas'),
      hops: [
        TraceHop(
          ttl: 1,
          linha: 'TTL 1: 192.0.2.1 (2.1 ms)',
          endereco: '192.0.2.1',
          rttMs: 2.1,
        ),
      ],
    );

    final json = result.toJson();
    expect(json['host'], '8.8.8.8');
    expect(json['ping']['mediaMs'], 12.5);
    expect(json['traceroute'][0]['endereco'], '192.0.2.1');
  });
}
