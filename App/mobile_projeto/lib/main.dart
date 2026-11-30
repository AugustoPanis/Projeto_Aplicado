import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'core/app_colors.dart';
import 'controllers/auth_controller.dart';
import 'screens/login_screen.dart';
import 'services/device_context_service.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  Get.put(AuthController(), permanent: true);
  runApp(const MyApp());
  await DeviceContextService.pedirPermissoes();
}

class MyApp extends StatelessWidget {
  const MyApp({Key? key}) : super(key: key);

  @override
  Widget build(BuildContext context) {
    return GetMaterialApp(
      title: 'IXC ACS Mobile',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        scaffoldBackgroundColor: AppColors.background,
        primaryColor: AppColors.primaryNeon,
        colorScheme: const ColorScheme.dark(
          primary: AppColors.primaryNeon,
          surface: AppColors.cardBackground,
        ),
        appBarTheme: const AppBarTheme(
          backgroundColor: AppColors.cardBackground,
          elevation: 0,
          centerTitle: true,
        ),
        useMaterial3: true,
      ),
      home: LoginScreen(),
    );
  }
}