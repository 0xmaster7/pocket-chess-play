import plistlib
import sys
from pathlib import Path

platform, output = sys.argv[1:]
info = {
    "CFBundleDevelopmentRegion": "en",
    "CFBundleDisplayName": "Pocket Chess",
    "CFBundleExecutable": "PocketChess",
    "CFBundleIdentifier": "com.pocketchess.offline",
    "CFBundleInfoDictionaryVersion": "6.0",
    "CFBundleName": "Pocket Chess",
    "CFBundlePackageType": "APPL",
    "CFBundleShortVersionString": "1.0.0",
    "CFBundleVersion": "1",
}
if platform == "ios":
    info.update(CFBundleSupportedPlatforms=["iPhoneOS"], MinimumOSVersion="15.4",
                UIDeviceFamily=[1, 2], UILaunchScreen={},
                UISupportedInterfaceOrientations=[
                    "UIInterfaceOrientationPortrait", "UIInterfaceOrientationLandscapeLeft",
                    "UIInterfaceOrientationLandscapeRight",
                ])
else:
    info.update(CFBundleSupportedPlatforms=["MacOSX"], LSMinimumSystemVersion="12.3",
                NSHighResolutionCapable=True)
Path(output).write_bytes(plistlib.dumps(info))
