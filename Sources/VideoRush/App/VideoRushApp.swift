import SwiftUI

@main
struct VideoRushApp: App {
    @StateObject private var editor = EditorViewModel()

    var body: some Scene {
        WindowGroup("Video Rush") {
            EditorView()
                .environmentObject(editor)
                .frame(minWidth: 1200, minHeight: 720)
        }
        .windowStyle(.titleBar)
        .commands {
            CommandGroup(replacing: .newItem) {
                Button("New Project") { editor.newProject() }
                    .keyboardShortcut("n", modifiers: [.command])
            }
            CommandMenu("Edit") {
                Button("Split at Playhead") { editor.splitAtPlayhead() }
                    .keyboardShortcut("b", modifiers: [.command])
                Button("Delete Selected Clip") { editor.deleteSelectedClip() }
                    .keyboardShortcut(.delete, modifiers: [])
            }
            CommandMenu("File") {
                Button("Import Media…") {
                    Task { await editor.importMedia() }
                }
                .keyboardShortcut("i", modifiers: [.command])
                Divider()
                Button("Export…") {
                    Task { await editor.runExport(preset: .p1080) }
                }
                .keyboardShortcut("e", modifiers: [.command])
            }
        }
    }
}
