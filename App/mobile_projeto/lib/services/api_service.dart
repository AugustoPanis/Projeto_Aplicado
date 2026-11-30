import 'dart:convert';

import 'package:http/http.dart' as http;

import '../core/api_config.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode});
  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

class ApiService {
  static Future<Map<String, dynamic>> login({
    required String cpf,
    required String senha,
  }) async {
    final response = await _post(
      '/auth/login',
      {'cpf': cpf, 'senha': senha},
    );
    return response;
  }

  static Future<Map<String, dynamic>> criarTeste({
    required String tokenApp,
    required Map<String, dynamic> body,
  }) async {
    return _post(
      '/testes',
      body,
      headers: {'Authorization': 'Bearer $tokenApp'},
    );
  }

  static Future<Map<String, dynamic>> _post(
    String path,
    Map<String, dynamic> body, {
    Map<String, String>? headers,
  }) async {
    final uri = Uri.parse('$kApiBaseUrl$path');
    late http.Response response;
    try {
      response = await http
          .post(
            uri,
            headers: {
              'Content-Type': 'application/json',
              ...?headers,
            },
            body: jsonEncode(body),
          )
          .timeout(const Duration(seconds: 30));
    } catch (_) {
      throw ApiException(
        'Não foi possível falar com o servidor em $kApiBaseUrl.',
      );
    }

    Map<String, dynamic> json = {};
    if (response.body.isNotEmpty) {
      final decoded = jsonDecode(response.body);
      if (decoded is Map<String, dynamic>) json = decoded;
    }

    if (response.statusCode >= 400) {
      throw ApiException(
        json['error']?.toString() ?? 'Erro ${response.statusCode} ao chamar $path.',
        statusCode: response.statusCode,
      );
    }
    return json;
  }
}
