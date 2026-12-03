const fs = require('fs');
const path = require('path');
const { IOSConfig, withFinalizedMod } = require('expo/config-plugins');

// expo-splash-screen's removeImageFromSplashScreen leaves behind two template
// constraints referencing EXPO-SplashScreen, fails to drop SplashScreenLogo at
// index 0, and defaults SplashScreenBackground's fallback color to pure white.
// Running in the finalized mod guarantees this overwrites SplashScreen.storyboard
// after expo-splash-screen's splashScreenStoryboard base mod has written it.
const CLEAN_STORYBOARD = `<?xml version="1.0" encoding="UTF-8"?>
<document type="com.apple.InterfaceBuilder3.CocoaTouch.Storyboard.XIB" version="3.0" toolsVersion="32700.99.1234" targetRuntime="iOS.CocoaTouch" propertyAccessControl="none" useAutolayout="YES" launchScreen="YES" useTraitCollections="YES" useSafeAreas="YES" colorMatched="YES" initialViewController="EXPO-VIEWCONTROLLER-1">
    <device id="retina6_12" orientation="portrait" appearance="light"/>
    <dependencies>
        <deployment identifier="iOS"/>
        <plugIn identifier="com.apple.InterfaceBuilder.IBCocoaTouchPlugin" version="22685"/>
        <capability name="Safe area layout guides" minToolsVersion="9.0"/>
        <capability name="documents saved in the Xcode 8 format" minToolsVersion="8.0"/>
    </dependencies>
    <scenes>
        <!--View Controller-->
        <scene sceneID="EXPO-SCENE-1">
            <objects>
                <viewController storyboardIdentifier="SplashScreenViewController" id="EXPO-VIEWCONTROLLER-1" sceneMemberID="viewController">
                    <view key="view" userInteractionEnabled="NO" contentMode="scaleToFill" insetsLayoutMarginsFromSafeArea="NO" id="EXPO-ContainerView" userLabel="ContainerView">
                        <rect key="frame" x="0.0" y="0.0" width="393" height="852"/>
                        <autoresizingMask key="autoresizingMask" flexibleMaxX="YES" flexibleMaxY="YES"/>
                        <viewLayoutGuide key="safeArea" id="Rmq-lb-GrQ"/>
                        <color key="backgroundColor" name="SplashScreenBackground"/>
                    </view>
                </viewController>
                <placeholder placeholderIdentifier="IBFirstResponder" id="EXPO-PLACEHOLDER-1" userLabel="First Responder" sceneMemberID="firstResponder"/>
            </objects>
            <point key="canvasLocation" x="140.625" y="129.4921875"/>
        </scene>
    </scenes>
    <resources>
        <namedColor name="SplashScreenBackground">
            <color alpha="1.000" blue="0.949019607843137" green="0.972549019607843" red="0.992156862745098" customColorSpace="sRGB" colorSpace="custom"/>
        </namedColor>
    </resources>
</document>
`;

module.exports = function withCleanSplashStoryboard(config) {
  return withFinalizedMod(config, [
    'ios',
    async (config) => {
      const sourceRoot = IOSConfig.Paths.getSourceRoot(config.modRequest.projectRoot);
      const storyboardPath = path.join(sourceRoot, 'SplashScreen.storyboard');
      let existing = null;
      if (fs.existsSync(storyboardPath)) {
        existing = await fs.promises.readFile(storyboardPath, 'utf8');
      }
      if (existing !== CLEAN_STORYBOARD) {
        await fs.promises.mkdir(sourceRoot, { recursive: true });
        await fs.promises.writeFile(storyboardPath, CLEAN_STORYBOARD, 'utf8');
      }
      return config;
    },
  ]);
};
