import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../screens/dashboard_screen.dart';
import '../services/api_service.dart';

class AuthController extends GetxController {
  final cpfController = TextEditingController();
  final senhaController = TextEditingController();
  final carregando = false.obs;

  static const _jwtKey = 'jwt';
  static const _tokenAppKey = 'token_app';
  static const _nomeKey = 'cliente_nome';

  String? jwt;
  String? tokenApp;
  String? nome;

  @override
  void onInit() {
    super.onInit();
    restaurarSessao();
  }

  Future<void> restaurarSessao() async {
    final prefs = await SharedPreferences.getInstance();
    jwt = prefs.getString(_jwtKey);
    tokenApp = prefs.getString(_tokenAppKey);
    nome = prefs.getString(_nomeKey);
  }

  Future<void> entrar() async {
    final cpf = cpfController.text.replaceAll(RegExp(r'\D'), '');
    final senha = senhaController.text.trim();

    if (cpf.length != 11) {
      _erro('Informe um CPF com 11 dígitos.');
      return;
    }
    if (senha != cpf.substring(cpf.length - 5)) {
      _erro('A senha deve ser os 5 últimos dígitos do CPF.');
      return;
    }

    carregando.value = true;
    try {
      final resposta = await ApiService.login(cpf: cpf, senha: senha);
      jwt = resposta['token']?.toString();
      tokenApp = resposta['tokenApp']?.toString();
      final usuario = resposta['usuario'];
      if (usuario is Map) {
        nome = usuario['nome']?.toString();
      }
      if (jwt == null || jwt!.isEmpty) {
        throw ApiException('O servidor não devolveu o JWT.');
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.setString(_jwtKey, jwt!);
      if (tokenApp != null && tokenApp!.isNotEmpty) {
        await prefs.setString(_tokenAppKey, tokenApp!);
      } else {
        await prefs.remove(_tokenAppKey);
        tokenApp = null;
      }
      if (nome != null) await prefs.setString(_nomeKey, nome!);

      Get.off(() => DashboardScreen());
    } on ApiException catch (error) {
      _erro(error.message);
    } catch (error) {
      _erro('Falha no login: $error');
    } finally {
      carregando.value = false;
    }
  }

  void _erro(String mensagem) {
    Get.snackbar(
      'Login',
      mensagem,
      snackPosition: SnackPosition.BOTTOM,
      backgroundColor: Colors.black87,
      colorText: Colors.white,
    );
  }

  @override
  void onClose() {
    cpfController.dispose();
    senhaController.dispose();
    super.onClose();
  }
}
