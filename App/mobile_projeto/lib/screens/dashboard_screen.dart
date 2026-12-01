import 'package:flutter/material.dart';
import 'package:get/get_core/src/get_main.dart';
import 'package:get/get_instance/src/extension_instance.dart';
import 'package:get/get_navigation/src/extension_navigation.dart';
import 'package:get/get_state_manager/src/rx_flutter/rx_obx_widget.dart';
import '../core/app_colors.dart';
import '../controllers/network_test_controller.dart';
import '../services/network_probe_service.dart';
import 'history_screen.dart';

class DashboardScreen extends StatelessWidget {
  final NetworkTestController controller = Get.put(NetworkTestController());

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      appBar: AppBar(
        backgroundColor: AppColors.cardBackground,
        title: Text(
          'Diagnóstico de Conexão',
          style: TextStyle(color: Colors.white),
        ),
        actions: [
          IconButton(
            icon: Icon(Icons.history, color: AppColors.primaryNeon),
            onPressed: () => Get.to(() => HistoryScreen()),
          ),
        ],
      ),
      body: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(16.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildInfoCard(context),
                      const SizedBox(height: 16),
                      Obx(
                        () => GridView.count(
                          crossAxisCount: 2,
                          crossAxisSpacing: 16,
                          mainAxisSpacing: 16,
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          children: [
                            _buildMetricCard(
                              'Ping',
                              controller.ping.value,
                              Icons.speed,
                            ),
                            _buildMetricCard(
                              'Download',
                              controller.download.value,
                              Icons.download,
                            ),
                            _buildMetricCard(
                              'Upload',
                              controller.upload.value,
                              Icons.upload,
                            ),
                            _buildMetricCard(
                              'Latência',
                              controller.latencia.value,
                              Icons.network_check,
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 16),
                      Obx(
                        () => Container(
                          padding: const EdgeInsets.all(16),
                          decoration: BoxDecoration(
                            color: AppColors.cardBackground,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(
                              color: AppColors.primaryNeon.withOpacity(0.3),
                            ),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                'Traceroute',
                                style: TextStyle(
                                  color: AppColors.textSecondary,
                                ),
                              ),
                              const SizedBox(height: 8),
                              Text(
                                controller.tracerouteStatus.value,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 16,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 12),
                      Obx(() {
                        if (controller.serviceResults.isEmpty) {
                          return const SizedBox.shrink();
                        }
                        return Column(
                          children: controller.serviceResults
                              .map(_buildServiceResultCard)
                              .toList(),
                        );
                      }),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              Obx(
                () => ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: AppColors.primaryNeon,
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),
                  onPressed: controller.isTesting.value
                      ? null
                      : () => controller.runTests(),
                  child: controller.isTesting.value
                      ? const CircularProgressIndicator(color: Colors.white)
                      : const Text(
                          'INICIAR BATERIA DE TESTES',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildServiceResultCard(ServiceProbeResult result) {
    final pingValue = result.ping?.mediaMs;
    final perda = result.ping?.perdaPercentual;
    final metodo = result.ping?.metodo == 'tcp_connect_443'
        ? 'TCP/443'
        : 'ICMP';

    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: AppColors.primaryNeon.withOpacity(0.18)),
      ),
      child: ExpansionTile(
        tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 2),
        title: Text(
          result.target.label,
          style: const TextStyle(color: Colors.white),
        ),
        subtitle: Text(
          '${result.target.host} · Ping ${pingValue == null ? 'sem resposta' : '${pingValue.toStringAsFixed(0)} ms'}'
          '${perda == null ? '' : ' · perda ${perda.toStringAsFixed(0)}%'} · $metodo',
          style: TextStyle(color: AppColors.textSecondary, fontSize: 12),
        ),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
        children: [
          if (result.erroPing != null)
            _buildProbeMessage('Ping: ${result.erroPing!}'),
          if (result.erroTraceroute != null)
            _buildProbeMessage('Traceroute: ${result.erroTraceroute!}'),
          if (result.hops.isEmpty && result.erroTraceroute == null)
            _buildProbeMessage('Nenhum salto retornado.'),
          for (final hop in result.hops)
            Align(
              alignment: Alignment.centerLeft,
              child: Padding(
                padding: const EdgeInsets.only(top: 4),
                child: Text(
                  hop.linha,
                  style: TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildProbeMessage(String message) => Align(
    alignment: Alignment.centerLeft,
    child: Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Text(
        message,
        style: const TextStyle(color: Colors.orangeAccent, fontSize: 12),
      ),
    ),
  );

  Widget _buildInfoCard(BuildContext context) {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Row(
        children: [
          Icon(Icons.router, color: AppColors.textSecondary, size: 40),
          const SizedBox(width: 16),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Rede conectada',
                style: TextStyle(color: AppColors.textSecondary),
              ),
              Obx(
                () => SizedBox(
                  width: MediaQuery.of(context).size.width - 140,
                  child: Text(
                    controller.redeLabel.value,
                    style: TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.bold,
                      fontSize: 14,
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildMetricCard(String title, String value, IconData icon) {
    return Container(
      padding: EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(icon, color: AppColors.primaryNeon, size: 32),
          const SizedBox(height: 16),
          Text(title, style: TextStyle(color: AppColors.textSecondary)),
          const SizedBox(height: 8),
          Text(
            value,
            style: TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.bold,
            ),
          ),
        ],
      ),
    );
  }
}
