import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:parking_spot/controllers/auth_controller.dart';
import 'package:parking_spot/controllers/network_test_controller.dart';
import 'package:parking_spot/core/app_colors.dart';
import 'package:parking_spot/main.dart';
import 'package:parking_spot/screens/dashboard_screen.dart';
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
    expect(label.style?.color, AppColors.background);
    expect(tester.takeException(), isNull);
  });

  testWidgets('shows a visual completion message after tests finish', (
    tester,
  ) async {
    final controller = _TestNetworkTestController();
    Get.put<NetworkTestController>(controller);
    controller.serviceResults.add(
      ServiceProbeResult(
        target: const ProbeTarget(
          id: 'google',
          label: 'Google DNS',
          host: '8.8.8.8',
        ),
        hops: [],
      ),
    );

    await tester.pumpWidget(GetMaterialApp(home: DashboardScreen()));
    await tester.pump();

    expect(find.text('Testes finalizados'), findsOneWidget);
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

class _TestNetworkTestController extends NetworkTestController {
  @override
  // ignore: must_call_super
  void onInit() {}
}
