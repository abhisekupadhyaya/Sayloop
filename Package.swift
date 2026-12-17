// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "Sayloop",
    platforms: [.macOS(.v13)],
    products: [.executable(name: "Sayloop", targets: ["Sayloop"])],
    targets: [.executableTarget(name: "Sayloop")]
)
