import 'package:flutter/material.dart';
import 'package:get/get_core/src/get_main.dart';
import 'package:get/get_instance/src/extension_instance.dart';
import 'package:get/get_state_manager/src/rx_flutter/rx_obx_widget.dart';
import '../core/app_colors.dart';
import '../controllers/network_test_controller.dart';
import '../services/network_probe_service.dart';
import 'history_screen.dart';

class DashboardScreen extends StatefulWidget {
  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final NetworkTestController controller = Get.put(NetworkTestController());
  int _tab = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Column(
        children: [
          _buildTopbar(),
          Expanded(
            child: Container(
              decoration: const BoxDecoration(
                color: AppColors.surface,
                borderRadius: BorderRadius.only(topLeft: Radius.circular(22)),
                border: Border(
                  top: BorderSide(color: AppColors.border),
                  left: BorderSide(color: AppColors.border),
                ),
              ),
              child: _tab == 0 ? _buildDiagnostico() : HistoryScreen(),
            ),
          ),
        ],
      ),
      bottomNavigationBar: _buildRail(),
    );
  }

  Widget _buildTopbar() {
    final atual = _tab == 0 ? 'Diagnóstico' : 'Histórico';
    return SafeArea(
      bottom: false,
      child: Padding(
        padding: const EdgeInsets.fromLTRB(20, 14, 20, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text(
                  'PAINEL',
                  style: TextStyle(
                    color: Color(0xFF626E80),
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 1.1,
                  ),
                ),
                const Padding(
                  padding: EdgeInsets.symmetric(horizontal: 7),
                  child: Text(
                    '/',
                    style: TextStyle(color: Color(0xFF384456), fontSize: 10.5),
                  ),
                ),
                Text(
                  atual.toUpperCase(),
                  style: const TextStyle(
                    color: AppColors.primaryNeon,
                    fontSize: 10.5,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 1.1,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 7),
            Text(
              _tab == 0 ? 'Diagnóstico de conexão' : 'Histórico de testes',
              style: const TextStyle(
                color: AppColors.textPrimary,
                fontSize: 23,
                fontWeight: FontWeight.w700,
                letterSpacing: -0.4,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              _tab == 0
                  ? 'Ping, velocidade e rota da rede conectada'
                  : 'Baterias já executadas neste aparelho',
              style: const TextStyle(
                color: AppColors.textSecondary,
                fontSize: 12.5,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildRail() {
    return Container(
      decoration: const BoxDecoration(
        color: Color(0xF50A111B),
        border: Border(top: BorderSide(color: AppColors.border)),
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 64,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              _railItem(0, Icons.speed_rounded, 'Diagnóstico'),
              const SizedBox(width: 8),
              _railItem(1, Icons.history_rounded, 'Histórico'),
            ],
          ),
        ),
      ),
    );
  }

  Widget _railItem(int index, IconData icon, String label) {
    final active = _tab == index;
    return InkWell(
      borderRadius: BorderRadius.circular(12),
      onTap: () => setState(() => _tab = index),
      child: Container(
        width: 72,
        height: 48,
        decoration: BoxDecoration(
          color: active ? const Color(0x0FFFFFFF) : Colors.transparent,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              icon,
              size: 20,
              color: active ? Colors.white : const Color(0xFF7D889B),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                fontSize: 10,
                fontWeight: FontWeight.w600,
                color: active ? Colors.white : const Color(0xFF7D889B),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDiagnostico() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 18, 16, 8),
      child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Expanded(
                child: SingleChildScrollView(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      _buildInfoCard(),
                      const SizedBox(height: 16),
                      Obx(
                        () => GridView.count(
                          crossAxisCount: 2,
                          crossAxisSpacing: 12,
                          mainAxisSpacing: 12,
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          childAspectRatio: 1.2,
                          children: [
                            _buildMetricCard(
                              'Ping',
                              controller.ping.value,
                              Icons.speed,
                              AppColors.primaryNeon,
                              AppColors.mintSoft,
                            ),
                            _buildMetricCard(
                              'Download',
                              controller.download.value,
                              Icons.download,
                              AppColors.accentBlue,
                              AppColors.blueSoft,
                            ),
                            _buildMetricCard(
                              'Upload',
                              controller.upload.value,
                              Icons.upload,
                              const Color(0xFFF5B942),
                              const Color(0x24F5B942),
                            ),
                            _buildMetricCard(
                              'Latência',
                              controller.latencia.value,
                              Icons.network_check,
                              const Color(0xFFA855F7),
                              const Color(0x24A855F7),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(height: 12),
                      Obx(() {
                        if (controller.isTesting.value ||
                            controller.serviceResults.isEmpty) {
                          return const SizedBox.shrink();
                        }
                        return _buildCompletionCard();
                      }),
                      const SizedBox(height: 12),
                      Obx(
                        () => Container(
                          padding: const EdgeInsets.all(18),
                          decoration: BoxDecoration(
                            color: AppColors.cardBackground,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: AppColors.border),
                          ),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Container(
                                    width: 34,
                                    height: 34,
                                    decoration: BoxDecoration(
                                      color: AppColors.blueSoft,
                                      borderRadius: BorderRadius.circular(10),
                                    ),
                                    child: const Icon(
                                      Icons.alt_route_rounded,
                                      color: AppColors.accentBlue,
                                      size: 18,
                                    ),
                                  ),
                                  const SizedBox(width: 11),
                                  const Text(
                                    'Traceroute',
                                    style: TextStyle(
                                      color: AppColors.textPrimary,
                                      fontSize: 14,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 12),
                              Text(
                                controller.tracerouteStatus.value,
                                style: const TextStyle(
                                  color: AppColors.textSecondary,
                                  fontSize: 13,
                                  height: 1.45,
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
                    foregroundColor: const Color(0xFF04140D),
                    disabledBackgroundColor: AppColors.primaryNeon.withValues(alpha: 0.45),
                    minimumSize: const Size.fromHeight(54),
                    elevation: 0,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(14),
                    ),
                  ),
                  onPressed: controller.isTesting.value
                      ? null
                      : () => controller.runTests(),
                  child: controller.isTesting.value
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.4,
                            color: Color(0xFF04140D),
                          ),
                        )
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
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(14),
        clipBehavior: Clip.antiAlias,
        child: ExpansionTile(
          tilePadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          iconColor: AppColors.primaryNeon,
          collapsedIconColor: AppColors.textSecondary,
          title: Text(
            result.target.label,
            style: const TextStyle(
              color: AppColors.textPrimary,
              fontWeight: FontWeight.w600,
            ),
          ),
          subtitle: Text(
            '${result.target.host} · Ping ${pingValue == null ? 'sem resposta' : '${pingValue.toStringAsFixed(0)} ms'}'
            '${perda == null ? '' : ' · perda ${perda.toStringAsFixed(0)}%'} · $metodo',
            style: const TextStyle(
              color: AppColors.textSecondary,
              fontSize: 12,
            ),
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
                    style: const TextStyle(
                      color: AppColors.textSecondary,
                      fontSize: 12,
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }

  Widget _buildProbeMessage(String message) => Align(
    alignment: Alignment.centerLeft,
    child: Padding(
      padding: const EdgeInsets.only(top: 4),
      child: Text(
        message,
        style: const TextStyle(
          color: Color(0xFFF5B942),
          fontSize: 12,
          height: 1.4,
        ),
      ),
    ),
  );

  Widget _buildInfoCard() {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [AppColors.cardElevated, AppColors.cardBackground],
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppColors.border),
      ),
      child: Row(
        children: [
          Container(
            width: 48,
            height: 48,
            decoration: BoxDecoration(
              color: AppColors.mintSoft,
              borderRadius: BorderRadius.circular(14),
            ),
            child: const Icon(
              Icons.router_rounded,
              color: AppColors.primaryNeon,
              size: 25,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Rede conectada',
                  style: TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
                const SizedBox(height: 4),
                Obx(
                  () => Text(
                    controller.redeLabel.value,
                    maxLines: 2,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(
                      color: AppColors.textPrimary,
                      fontWeight: FontWeight.w600,
                      fontSize: 13,
                      height: 1.35,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildMetricCard(
    String title,
    String value,
    IconData icon,
    Color accent,
    Color accentSoft,
  ) {
    return Container(
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: AppColors.cardBackground,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: accentSoft,
              borderRadius: BorderRadius.circular(11),
            ),
            child: Icon(icon, color: accent, size: 20),
          ),
          const Spacer(),
          Text(
            title,
            style: const TextStyle(
              color: AppColors.textSecondary,
              fontSize: 12,
            ),
          ),
          const SizedBox(height: 3),
          FittedBox(
            fit: BoxFit.scaleDown,
            alignment: Alignment.centerLeft,
            child: Text(
              value,
              style: const TextStyle(
                color: AppColors.textPrimary,
                fontSize: 20,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildCompletionCard() {
    return Container(
      margin: const EdgeInsets.only(top: 4),
      padding: const EdgeInsets.all(15),
      decoration: BoxDecoration(
        color: AppColors.mintSoft,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: AppColors.primaryNeon.withValues(alpha: 0.25),
        ),
      ),
      child: const Row(
        children: [
          Icon(
            Icons.check_circle_outline_rounded,
            color: AppColors.primaryNeon,
            size: 22,
          ),
          SizedBox(width: 11),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Testes finalizados',
                  style: TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 13,
                    fontWeight: FontWeight.w700,
                  ),
                ),
                SizedBox(height: 2),
                Text(
                  'Os resultados da bateria estão prontos.',
                  style: TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
