// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "VideoRush",
    platforms: [.macOS(.v13)],
    products: [
        .executable(name: "VideoRush", targets: ["VideoRush"])
    ],
    targets: [
        .executableTarget(
            name: "VideoRush",
            path: "Sources/VideoRush"
        )
    ]
)
