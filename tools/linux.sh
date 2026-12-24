#!/bin/sh
# Readies an Ubuntu 24.04 machine, such as a CI runner, to build, test and draw: the system libraries, a Vulkan driver that
# needs no graphics card, Blood, and wgpu-native 29.
set -eu
SUDO=$([ "$(id -u)" = 0 ] || echo sudo)
$SUDO apt-get update -qq
$SUDO apt-get install -y -qq --no-install-recommends clang-20 lld-20 curl unzip mesa-vulkan-drivers libvulkan1 libwayland-dev \
    libxkbcommon-dev libxkbcommon-x11-dev libxcb1-dev libxcb-randr0-dev libharfbuzz-dev libfontconfig-dev libfreetype-dev libdbus-1-dev \
    python3-pil
work=$(mktemp -d)
cd "$work"
if [ ! -x "$HOME/.blood/toolchains/v0.0.19/blood" ]; then
    curl --retry 5 --retry-all-errors -fsSLO https://github.com/anomalyco/blood/raw/v0.0.19/tools/install/install.sh
    sh install.sh --version 0.0.19
fi
if [ ! -e /usr/local/lib/libwgpu_native.so ]; then
    # The Python binding carries the library and its headers, built for Linux.
    curl --retry 5 --retry-all-errors -fsSL -o wgpu.zip https://files.pythonhosted.org/packages/2b/c6/67fcf94c78fd6006529887b43ca99e6ecbdbfb6df100cd4d85b4627402ac/wgpu-0.33.0-py3-none-manylinux_2_28_x86_64.whl
    echo "5e13ce9f94350f7c70de9edb0fd2843dd38f474fac5aaaca01611ef6dc011c96  wgpu.zip" | sha256sum -c -
    unzip -q wgpu.zip 'wgpu/resources/*'
    $SUDO mkdir -p /usr/local/include/webgpu
    $SUDO cp wgpu/resources/webgpu.h wgpu/resources/wgpu.h /usr/local/include/webgpu/
    $SUDO cp wgpu/resources/libwgpu_native-release.so /usr/local/lib/libwgpu_native.so
    $SUDO ldconfig
fi
rm -r "$work"
