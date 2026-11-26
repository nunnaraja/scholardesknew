import struct
import os

def build_pe_executable(output_path, target_file="ScholarDesk-Offline-Desktop.html"):
    # Target file string and operation
    target_bytes = target_file.encode('ascii') + b'\x00'
    op_bytes = b'open\x00'
    shell32_dll = b'SHELL32.dll\x00'
    kernel32_dll = b'KERNEL32.dll\x00'
    shellexec_name = b'\x00\x00ShellExecuteA\x00'
    exitproc_name = b'\x00\x00ExitProcess\x00'

    # Align helper
    def align(val, alignment):
        return (val + alignment - 1) & ~(alignment - 1)

    image_base = 0x00400000
    section_align = 0x1000
    file_align = 0x200

    # Layout:
    # Headers: 0x000 - 0x3FF (file size: 0x400)
    # Section 1: .text (RVA: 0x1000)
    # Section 2: .rdata (RVA: 0x2000)

    # In .rdata:
    # We will lay out:
    # 1. IAT (Import Address Table):
    #    - IAT for Shell32: [ptr to ShellExecuteA hint/name, 0] (8 bytes)
    #    - IAT for Kernel32: [ptr to ExitProcess hint/name, 0] (8 bytes)
    # 2. Import Directory Table (IDT):
    #    - Entry for Shell32: 20 bytes
    #    - Entry for Kernel32: 20 bytes
    #    - Null Entry: 20 bytes
    #    Total IDT: 60 bytes
    # 3. ILT (Import Lookup Table):
    #    - ILT for Shell32: 8 bytes
    #    - ILT for Kernel32: 8 bytes
    # 4. Hint/Name Table + DLL Names + Strings

    # Calculate offsets within .rdata:
    iat_offset = 0
    iat_shell_offset = iat_offset           # 0
    iat_kernel_offset = iat_offset + 8      # 8
    iat_size = 16                           # 16 bytes

    idt_offset = iat_offset + iat_size      # 16
    idt_size = 20 * 3                       # 60 bytes

    ilt_offset = idt_offset + idt_size      # 76
    ilt_shell_offset = ilt_offset           # 76
    ilt_kernel_offset = ilt_offset + 8      # 84
    ilt_size = 16                           # 16 bytes

    names_offset = ilt_offset + ilt_size    # 92
    
    # We will append strings sequentially after names_offset:
    shell32_name_off = names_offset
    kernel32_name_off = shell32_name_off + len(shell32_dll)
    shellexec_hint_off = kernel32_name_off + len(kernel32_dll)
    exitproc_hint_off = shellexec_hint_off + len(shellexec_name)
    op_str_off = exitproc_hint_off + len(exitproc_name)
    target_str_off = op_str_off + len(op_bytes)
    
    rdata_unpadded_len = target_str_off + len(target_bytes)
    rdata_virtual_size = align(rdata_unpadded_len, 16)
    rdata_raw_size = align(rdata_virtual_size, file_align)

    rdata_rva = 0x2000

    # Addresses for code
    iat_shell_addr = image_base + rdata_rva + iat_shell_offset
    iat_kernel_addr = image_base + rdata_rva + iat_kernel_offset
    op_str_addr = image_base + rdata_rva + op_str_off
    target_str_addr = image_base + rdata_rva + target_str_off

    # Construct .text section (x86 32-bit):
    # push 1 (SW_SHOWNORMAL)  -> 6A 01
    # push 0 (lpDirectory)    -> 6A 00
    # push 0 (lpParameters)   -> 6A 00
    # push target_str_addr    -> 68 [4 bytes]
    # push op_str_addr        -> 68 [4 bytes]
    # push 0 (hwnd)           -> 6A 00
    # call [iat_shell_addr]   -> FF 15 [4 bytes]
    # push 0 (uExitCode)      -> 6A 00
    # call [iat_kernel_addr]  -> FF 15 [4 bytes]
    # ret                     -> C3

    code = bytearray()
    code += b'\x6a\x01'
    code += b'\x6a\x00'
    code += b'\x6a\x00'
    code += b'\x68' + struct.pack('<I', target_str_addr)
    code += b'\x68' + struct.pack('<I', op_str_addr)
    code += b'\x6a\x00'
    code += b'\xff\x15' + struct.pack('<I', iat_shell_addr)
    code += b'\x6a\x00'
    code += b'\xff\x15' + struct.pack('<I', iat_kernel_addr)
    code += b'\xc3'

    text_virtual_size = len(code)
    text_raw_size = align(text_virtual_size, file_align)
    text_rva = 0x1000

    # Build .rdata section bytes:
    rdata = bytearray(rdata_raw_size)

    # 1. Fill IAT
    shellexec_hint_rva = rdata_rva + shellexec_hint_off
    exitproc_hint_rva = rdata_rva + exitproc_hint_off

    struct.pack_into('<II', rdata, iat_shell_offset, shellexec_hint_rva, 0)
    struct.pack_into('<II', rdata, iat_kernel_offset, exitproc_hint_rva, 0)

    # 2. Fill ILT (identical to IAT initially)
    struct.pack_into('<II', rdata, ilt_shell_offset, shellexec_hint_rva, 0)
    struct.pack_into('<II', rdata, ilt_kernel_offset, exitproc_hint_rva, 0)

    # 3. Fill IDT (Import Directory Table)
    # Entry 0: Shell32
    # struct: OriginalFirstThunk (ILT RVA), TimeDateStamp, ForwarderChain, Name RVA, FirstThunk (IAT RVA)
    shell32_ilt_rva = rdata_rva + ilt_shell_offset
    shell32_name_rva = rdata_rva + shell32_name_off
    shell32_iat_rva = rdata_rva + iat_shell_offset

    struct.pack_into('<IIIII', rdata, idt_offset,
                     shell32_ilt_rva, 0, 0, shell32_name_rva, shell32_iat_rva)

    # Entry 1: Kernel32
    kernel32_ilt_rva = rdata_rva + ilt_kernel_offset
    kernel32_name_rva = rdata_rva + kernel32_name_off
    kernel32_iat_rva = rdata_rva + iat_kernel_offset

    struct.pack_into('<IIIII', rdata, idt_offset + 20,
                     kernel32_ilt_rva, 0, 0, kernel32_name_rva, kernel32_iat_rva)

    # Entry 2: Null terminator (20 bytes of 0, already 0)

    # 4. Fill strings and Hint/Name tables:
    rdata[shell32_name_off:shell32_name_off + len(shell32_dll)] = shell32_dll
    rdata[kernel32_name_off:kernel32_name_off + len(kernel32_dll)] = kernel32_dll
    rdata[shellexec_hint_off:shellexec_hint_off + len(shellexec_name)] = shellexec_name
    rdata[exitproc_hint_off:exitproc_hint_off + len(exitproc_name)] = exitproc_name
    rdata[op_str_off:op_str_off + len(op_bytes)] = op_bytes
    rdata[target_str_off:target_str_off + len(target_bytes)] = target_bytes

    # Now construct PE Headers:
    headers_raw_size = 0x400  # 1024 bytes
    pe_file = bytearray(headers_raw_size)

    # DOS Header (64 bytes):
    pe_file[0:2] = b'MZ'
    struct.pack_into('<H', pe_file, 0x3C, 0x80)  # e_lfanew = 128 (0x80)

    # DOS Stub:
    dos_stub = b"\x0e\x1f\xba\x0e\x00\xb4\x09\xcd\x21\xb8\x01\x4c\xcd\x21This program cannot be run in DOS mode.\r\r\n$\x00\x00\x00\x00\x00\x00\x00"
    pe_file[0x40:0x40 + len(dos_stub)] = dos_stub

    # PE Signature:
    pe_offset = 0x80
    pe_file[pe_offset:pe_offset + 4] = b'PE\x00\x00'

    # COFF File Header (20 bytes):
    # Machine: 0x014c (i386)
    # NumberOfSections: 2
    # TimeDateStamp: 0x66000000
    # PointerToSymbolTable: 0
    # NumberOfSymbols: 0
    # SizeOfOptionalHeader: 224 (0xE0)
    # Characteristics: 0x0102 (EXECUTABLE_IMAGE | 32BIT_MACHINE)
    coff_header = struct.pack('<HHIIIHH',
                              0x014C, 2, 0x66000000, 0, 0, 224, 0x0102)
    pe_file[pe_offset + 4:pe_offset + 24] = coff_header

    # Optional Header (Standard + Windows + Data Directories = 224 bytes):
    opt_offset = pe_offset + 24
    entry_point_rva = text_rva
    size_of_image = align(rdata_rva + rdata_virtual_size, section_align)

    # Standard fields (28 bytes)
    magic = 0x010B  # PE32
    major_linker = 1
    minor_linker = 0
    size_of_code = text_raw_size
    size_of_init_data = rdata_raw_size
    size_of_uninit_data = 0
    base_of_code = text_rva
    base_of_data = rdata_rva

    std_fields = struct.pack('<HBBIIIIII',
                             magic, major_linker, minor_linker,
                             size_of_code, size_of_init_data, size_of_uninit_data,
                             entry_point_rva, base_of_code, base_of_data)

    # Windows specific fields (68 bytes)
    image_base_val = image_base
    sec_align = section_align
    file_align_val = file_align
    maj_os = 4
    min_os = 0
    maj_img = 0
    min_img = 0
    maj_sub = 4
    min_sub = 0
    win32_ver = 0
    size_of_img = size_of_image
    size_of_hdrs = headers_raw_size
    checksum = 0
    subsystem = 2  # IMAGE_SUBSYSTEM_WINDOWS_GUI (no console window!)
    dll_char = 0
    size_stack_res = 0x100000
    size_stack_com = 0x1000
    size_heap_res = 0x100000
    size_heap_com = 0x1000
    loader_flags = 0
    num_rva_sizes = 16

    win_fields = struct.pack('<IIIHHHHHHIIIIHHIIIIII',
                             image_base_val, sec_align, file_align_val,
                             maj_os, min_os, maj_img, min_img, maj_sub, min_sub, win32_ver,
                             size_of_img, size_of_hdrs, checksum, subsystem, dll_char,
                             size_stack_res, size_stack_com, size_heap_res, size_heap_com,
                             loader_flags, num_rva_sizes)

    # Data directories (16 entries * 8 bytes = 128 bytes)
    data_dirs = bytearray(128)
    # Entry 1: Import Directory (RVA and Size)
    import_dir_rva = rdata_rva + idt_offset
    import_dir_size = idt_size
    struct.pack_into('<II', data_dirs, 1 * 8, import_dir_rva, import_dir_size)
    # Entry 12: IAT Directory (RVA and Size)
    struct.pack_into('<II', data_dirs, 12 * 8, rdata_rva + iat_offset, iat_size)

    opt_header = std_fields + win_fields + data_dirs
    pe_file[opt_offset:opt_offset + 224] = opt_header

    # Section Headers (2 sections * 40 bytes = 80 bytes)
    sec_hdr_offset = opt_offset + 224

    # Section 1: .text
    # Name, VirtualSize, VirtualAddress, SizeOfRawData, PointerToRawData,
    # PointerToRelocations, PointerToLinenumbers, NumberOfRelocations, NumberOfLinenumbers, Characteristics
    text_ptr_raw = headers_raw_size
    text_sec_hdr = struct.pack('<8sIIIIIIHHI',
                               b'.text\x00\x00\x00',
                               text_virtual_size, text_rva,
                               text_raw_size, text_ptr_raw,
                               0, 0, 0, 0,
                               0x60000020)  # CNT_CODE | MEM_EXECUTE | MEM_READ

    # Section 2: .rdata
    rdata_ptr_raw = text_ptr_raw + text_raw_size
    rdata_sec_hdr = struct.pack('<8sIIIIIIHHI',
                                b'.rdata\x00\x00',
                                rdata_virtual_size, rdata_rva,
                                rdata_raw_size, rdata_ptr_raw,
                                0, 0, 0, 0,
                                0x40000040)  # CNT_INITIALIZED_DATA | MEM_READ

    pe_file[sec_hdr_offset:sec_hdr_offset + 40] = text_sec_hdr
    pe_file[sec_hdr_offset + 40:sec_hdr_offset + 80] = rdata_sec_hdr

    # Pad code to text_raw_size
    text_section = bytearray(text_raw_size)
    text_section[0:len(code)] = code

    # Combine all
    full_exe = pe_file + text_section + rdata

    with open(output_path, 'wb') as f:
        f.write(full_exe)

    print(f"[generate-exe] Successfully generated {output_path} ({len(full_exe)} bytes)")

if __name__ == '__main__':
    dist_dir = os.path.join(os.path.dirname(__file__), '..', 'dist')
    public_dir = os.path.join(os.path.dirname(__file__), '..', 'public')
    os.makedirs(dist_dir, exist_ok=True)
    os.makedirs(public_dir, exist_ok=True)

    dist_exe = os.path.join(dist_dir, 'ScholarDesk.exe')
    public_exe = os.path.join(public_dir, 'ScholarDesk.exe')

    build_pe_executable(dist_exe)
    build_pe_executable(public_exe)
