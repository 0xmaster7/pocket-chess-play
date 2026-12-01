#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <string>

int WINAPI wWinMain(HINSTANCE app, HINSTANCE, PWSTR, int) {
    wchar_t data[MAX_PATH];
    if (FAILED(SHGetFolderPathW(nullptr, CSIDL_LOCAL_APPDATA | CSIDL_FLAG_CREATE,
                               nullptr, SHGFP_TYPE_CURRENT, data)))
        return 1;

    const std::wstring directory = std::wstring(data) + L"\\Pocket Chess";
    CreateDirectoryW(directory.c_str(), nullptr);
    const std::wstring path = directory + L"\\pocket-chess.html";

    HRSRC resource = FindResourceW(app, MAKEINTRESOURCEW(1), MAKEINTRESOURCEW(10));
    HGLOBAL loaded = resource ? LoadResource(app, resource) : nullptr;
    const void* bytes = loaded ? LockResource(loaded) : nullptr;
    const DWORD size = resource ? SizeofResource(app, resource) : 0;
    if (!bytes || !size)
        return 1;

    HANDLE file = CreateFileW(path.c_str(), GENERIC_WRITE, 0, nullptr, CREATE_ALWAYS,
                              FILE_ATTRIBUTE_NORMAL, nullptr);
    DWORD written = 0;
    bool saved = file != INVALID_HANDLE_VALUE && WriteFile(file, bytes, size, &written, nullptr)
                 && written == size;
    if (file != INVALID_HANDLE_VALUE)
        CloseHandle(file);
    if (saved && reinterpret_cast<INT_PTR>(ShellExecuteW(nullptr, L"open", path.c_str(),
                                                      nullptr, nullptr, SW_SHOWNORMAL)) > 32)
        return 0;

    MessageBoxW(nullptr, L"Pocket Chess could not open in your default browser.",
                L"Pocket Chess", MB_OK | MB_ICONERROR);
    return 1;
}
