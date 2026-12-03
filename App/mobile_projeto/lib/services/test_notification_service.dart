import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:get/get.dart';

import '../core/app_colors.dart';

class TestNotificationService {
  TestNotificationService._();

  static final FlutterLocalNotificationsPlugin _plugin =
      FlutterLocalNotificationsPlugin();
  static bool _ready = false;

  static Future<void> init() async {
    if (_ready) return;
    const android = AndroidInitializationSettings('@mipmap/ic_launcher');
    await _plugin.initialize(const InitializationSettings(android: android));
    final androidPlugin = _plugin.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(
      const AndroidNotificationChannel(
        'bateria_testes',
        'Bateria de testes',
        description: 'Aviso quando a bateria de testes de rede termina',
        importance: Importance.high,
      ),
    );
    _ready = true;
  }

  static Future<void> bateriaFinalizada({required bool sucesso}) async {
    final titulo = sucesso
        ? 'Bateria de testes finalizada'
        : 'Bateria de testes interrompida';
    final mensagem = sucesso
        ? 'Os resultados da bateria estão prontos.'
        : 'A bateria terminou com falha. Veja o diagnóstico no app.';

    if (Get.context != null) {
      Get.rawSnackbar(
        snackPosition: SnackPosition.BOTTOM,
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 18),
        borderRadius: 12,
        backgroundColor: AppColors.cardElevated,
        borderColor: const Color(0x1FFFFFFF),
        borderWidth: 1,
        duration: const Duration(seconds: 4),
        messageText: Row(
          children: [
            Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: sucesso
                    ? AppColors.mintSoft
                    : const Color(0x24F5566C),
                borderRadius: BorderRadius.circular(9),
              ),
              child: Icon(
                sucesso
                    ? Icons.check_rounded
                    : Icons.error_outline_rounded,
                size: 16,
                color: sucesso
                    ? AppColors.primaryNeon
                    : const Color(0xFFF5566C),
              ),
            ),
            const SizedBox(width: 11),
            Expanded(
              child: Text(
                mensagem,
                style: const TextStyle(
                  color: AppColors.textPrimary,
                  fontSize: 13,
                  fontWeight: FontWeight.w500,
                ),
              ),
            ),
          ],
        ),
      );
    }

    try {
      await init();
      await _plugin.show(
        41,
        titulo,
        mensagem,
        const NotificationDetails(
          android: AndroidNotificationDetails(
            'bateria_testes',
            'Bateria de testes',
            channelDescription:
                'Aviso quando a bateria de testes de rede termina',
            importance: Importance.high,
            priority: Priority.high,
            icon: '@mipmap/ic_launcher',
          ),
        ),
      );
    } catch (_) {}
  }
}
