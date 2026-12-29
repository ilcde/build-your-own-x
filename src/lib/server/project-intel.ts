import {
  DIFFICULTY_LABELS,
  type DifficultyLevel,
  type DomainGroup,
  type ProjectPrep,
} from '#lib/catalog.ts';

export type EnrichedMeta = {
  domain: DomainGroup;
  difficulty: DifficultyLevel;
  difficultyLabel: (typeof DIFFICULTY_LABELS)[DifficultyLevel];
  prep: ProjectPrep;
};

type PartialIntel = {
  domain?: DomainGroup;
  difficulty?: DifficultyLevel;
  math?: string[];
  dsa?: string[];
  core?: string[];
  tip?: string;
};

type PatternRule = {
  match: RegExp;
  intel: PartialIntel;
};

const TOPIC_DEFAULTS: Record<
  string,
  Required<Omit<PartialIntel, 'tip'>> & { tip: string }
> = {
  '3D Renderer': {
    domain: 'Graphics & Game',
    difficulty: 3,
    math: [
      'Linear Algebra (Vectors, Matrices, Dot/Cross Product)',
      '3D Trigonometry & Ray-Geometry Intersection',
    ],
    dsa: ['Spatial Trees (BVH / KD-Tree)', '2D Framebuffer Arrays'],
    core: ['Camera Projection & Lighting Models', 'PPM/Pixel Buffer Rendering'],
    tip: 'Review 3D vector math and ray-sphere/ray-triangle intersection equations before starting.',
  },
  'AI Model': {
    domain: 'AI & ML',
    difficulty: 3,
    math: [
      'Matrix Multiplication & Linear Algebra',
      'Calculus (Chain Rule, Softmax, Cross-Entropy)',
      'Probability & Cosine Similarity',
    ],
    dsa: [
      'Tensors / Multi-dimensional Arrays',
      'Tokenizers, Vocabulary Maps & Vector Indexes',
    ],
    core: [
      'Transformer Attention / Diffusion Schedule',
      'Forward & Backward Passes',
    ],
    tip: 'Brush up on matrix shapes, softmax numerical stability, and gradient descent.',
  },
  'Augmented Reality': {
    domain: 'Graphics & Game',
    difficulty: 2,
    math: [
      '3D Coordinate Transforms & Quaternions',
      'Homography & Camera Calibration Matrices',
    ],
    dsa: ['Feature Keypoint Descriptors & Scene Graph'],
    core: ['Planar Tracking / OpenCV / AR SDK', '3D Object Anchoring'],
    tip: 'Understand 2D-to-3D camera projection and coordinate space transforms.',
  },
  'BitTorrent Client': {
    domain: 'Backend',
    difficulty: 3,
    math: [
      'Bitwise Operations & Piece Offset Arithmetic',
      'SHA-1 Checksum Verification',
    ],
    dsa: [
      'Recursive Bencode Parser (AST/Dict)',
      'Bitfield Sets & Concurrent Work Queues',
    ],
    core: [
      'TCP Peer Wire Protocol',
      'HTTP/UDP Tracker Communication & Piece Assembly',
    ],
    tip: 'Practice binary protocol framing and SHA-1 hashing over fixed-size byte chunks.',
  },
  'Blockchain / Cryptocurrency': {
    domain: 'Backend',
    difficulty: 2,
    math: [
      'Cryptographic Hashing (SHA-256) & Difficulty Targets',
      'Elliptic Curve Signatures (ECDSA)',
    ],
    dsa: ['Linked Hash Chain (Blocks)', 'Merkle Trees & UTXO/State Maps'],
    core: [
      'Proof-of-Work / PoS Consensus',
      'P2P Gossip & Transaction Validation',
    ],
    tip: 'Make sure you understand cryptographic hash chaining and Merkle verification.',
  },
  Bot: {
    domain: 'App & CLI',
    difficulty: 1,
    math: ['Basic Arithmetic & Rate-Limit Backoff'],
    dsa: ['JSON Payloads, Hash Maps & Event Queues'],
    core: [
      'HTTP REST / WebSocket APIs',
      'Webhooks, OAuth Tokens & Async Event Handling',
    ],
    tip: 'Start by testing API tokens and parsing webhook/JSON event payloads.',
  },
  'Command-Line Tool': {
    domain: 'App & CLI',
    difficulty: 1,
    math: ['Basic Arithmetic & Terminal Grid Coordinates'],
    dsa: ['String Buffers, Argument Parsing & Tree/Dir Traversal'],
    core: [
      'POSIX stdin/stdout, Flags & Exit Codes',
      'ANSI Escape Sequences / File I/O',
    ],
    tip: 'Focus on clean CLI argument parsing, error handling, and streaming I/O.',
  },
  Database: {
    domain: 'Backend',
    difficulty: 3,
    math: ['Page Alignment & Byte Offset Arithmetic'],
    dsa: [
      'B+Trees / LSM-Trees & Hash Indexes',
      'Append-Only Logs (WAL) & Buffer Pools',
    ],
    core: [
      'Disk Persistence & Serialization',
      'Query Parsing, Transactions & Compaction',
    ],
    tip: 'Review binary file I/O, page layouts, and B-Tree or log-structured index invariants.',
  },
  'Distributed Systems': {
    domain: 'Backend',
    difficulty: 4,
    math: ['Quorum Majority Math & Logical Clocks (Lamport)'],
    dsa: ['Replicated Append-Only Logs & Partitioned Queues'],
    core: [
      'RPC Networking, Leader Election & Fault Tolerance',
      'Consensus & Replication Semantics',
    ],
    tip: 'Study failure modes (network partitions, retries, idempotency) before coding.',
  },
  Docker: {
    domain: 'Systems',
    difficulty: 3,
    math: ['Bitwise Flags & UID/GID Range Mapping'],
    dsa: ['Process Trees & Mount/Overlay Directory Trees'],
    core: [
      'Linux Namespaces (PID, UTS, NET, MNT)',
      'cgroups, chroot/pivot_root & Syscalls',
    ],
    tip: 'Review Linux process isolation (`clone`, `unshare`) and filesystem mount points.',
  },
  'Embedded System': {
    domain: 'Embedded',
    difficulty: 2,
    math: [
      'Bitwise Logic, Hex & Register Masking',
      'Clock Divider & Baud Rate Arithmetic',
    ],
    dsa: ['Ring Buffers (UART/DMA) & State Machines'],
    core: [
      'Memory-Mapped I/O (MMIO) & GPIO Registers',
      'Interrupts, Timers, SPI/I2C/UART & no_std',
    ],
    tip: 'Keep the MCU datasheet and register bitfield map open while configuring peripherals.',
  },
  'Emulator / Virtual Machine': {
    domain: 'Systems',
    difficulty: 3,
    math: [
      'Hexadecimal, Two’s Complement & Bitwise Decoding',
      'Cycle Timing & Endianness Arithmetic',
    ],
    dsa: ['Instruction Dispatch Tables & Call Stack Arrays'],
    core: [
      'Fetch-Decode-Execute Loop & CPU Registers',
      'Memory Bus Mapping, Flags & Interrupts',
    ],
    tip: 'Start with opcode decoding and bitwise flag updates before adding display/audio.',
  },
  'Front-end Framework / Library': {
    domain: 'App & CLI',
    difficulty: 2,
    math: ['Basic Arithmetic & Index Diffing'],
    dsa: [
      'DOM/VDOM Trees & Tree Diffing',
      'Dependency Graphs & Observer/Pub-Sub Queues',
    ],
    core: [
      'Reactive State & Event Delegation',
      'Component Rendering & Fiber/Reconciliation',
    ],
    tip: 'Understand tree traversal and how state updates trigger minimal DOM mutations.',
  },
  Game: {
    domain: 'Graphics & Game',
    difficulty: 2,
    math: [
      '2D Geometry, Vectors & Collision Bounds',
      'Fixed-Timestep Delta Math',
    ],
    dsa: ['2D Grids, Entity Lists & Game State Stacks'],
    core: [
      'Game Loop (Input -> Update -> Render)',
      'Sprite Rendering, Audio & Collision Handling',
    ],
    tip: 'Separate your fixed-timestep update loop from rendering and input polling.',
  },
  Git: {
    domain: 'Compilers',
    difficulty: 2,
    math: ['SHA-1 Content Hashing'],
    dsa: [
      'Directed Acyclic Graph (Commit DAG)',
      'Merkle Trees (Blob/Tree Objects) & Line Diffing',
    ],
    core: [
      'Content-Addressable Storage (.git/objects)',
      'zlib Compression & Index Staging',
    ],
    tip: 'Understand how blobs, trees, and commits form an immutable Merkle DAG.',
  },
  'Memory Allocator': {
    domain: 'Systems',
    difficulty: 3,
    math: ['Power-of-Two Alignment & Pointer Offset Arithmetic'],
    dsa: [
      'Implicit/Explicit Free Lists & Boundary Tags',
      'Segregated Size Classes / Slab Pools',
    ],
    core: [
      'OS Heap Syscalls (sbrk / mmap)',
      'Block Splitting, Coalescing & Thread Safety',
    ],
    tip: 'Draw block headers, footers, and alignment padding on paper before coding.',
  },
  'Network Stack': {
    domain: 'Backend',
    difficulty: 3,
    math: [
      '16-bit Internet Checksum & Bitwise Packet Framing',
      'Subnet Mask & Sequence Wrap Arithmetic',
    ],
    dsa: ['Ring Buffers, Routing Tables & Finite State Machines'],
    core: [
      'Ethernet/ARP/IP/TCP Headers & Raw Sockets',
      'TAP/TUN Interfaces, Handshake & Retransmission',
    ],
    tip: 'Keep RFC header layouts and the TCP state machine diagram beside your code.',
  },
  'Neural Network': {
    domain: 'AI & ML',
    difficulty: 2,
    math: [
      'Linear Algebra (Dot Products & Matrices)',
      'Multivariable Calculus (Partial Derivatives, Chain Rule)',
    ],
    dsa: ['Dense Tensor/Matrix Buffers & Computation Graphs'],
    core: [
      'Forward Propagation, Loss Functions & Backprop',
      'SGD / Adam Optimization Loops',
    ],
    tip: 'Verify matrix dimensions at every layer and test gradients numerically on small inputs.',
  },
  'Operating System': {
    domain: 'Systems',
    difficulty: 4,
    math: ['Bitwise Page Table Flags & Hex Address Math'],
    dsa: ['Linked Task Queues, Page Bitmaps & Interrupt Tables'],
    core: [
      'Bootloader (Real/Protected/Long Mode) & GDT/IDT',
      'Virtual Memory Paging, Context Switching & Drivers',
    ],
    tip: 'Master x86/RISC-V boot stages, stack setup, and QEMU debugging before writing drivers.',
  },
  'Physics Engine': {
    domain: 'Graphics & Game',
    difficulty: 3,
    math: [
      'Classical Mechanics (Newton’s Laws, Torque, Inertia)',
      'Linear Algebra & Numerical Integration (Euler/Verlet)',
    ],
    dsa: ['Spatial Hashing / BVH Broad Phase & Contact Lists'],
    core: [
      'Broad/Narrow Phase Collision (SAT/GJK)',
      'Impulse Resolution & Constraint Solvers',
    ],
    tip: 'Review vector projection, dot products, and semi-implicit Euler integration.',
  },
  Processor: {
    domain: 'Embedded',
    difficulty: 4,
    math: ['Boolean Algebra & Two’s Complement Arithmetic'],
    dsa: ['Finite State Machines & Register File Arrays'],
    core: [
      'Combinational/Sequential Digital Logic (HDL)',
      'ALU, Instruction Decode & Control Datapath',
    ],
    tip: 'Simulate small modules (ALU, register file) in isolation before wiring the full CPU.',
  },
  'Programming Language': {
    domain: 'Compilers',
    difficulty: 3,
    math: ['Formal Grammars (BNF/CFG) & Operator Precedence'],
    dsa: [
      'Abstract Syntax Trees (AST) & Symbol Tables',
      'Stacks, Scoped Hash Maps & Bytecode Arrays',
    ],
    core: [
      'Lexing, Recursive-Descent / Pratt Parsing',
      'Evaluation, Type Checking or Machine Codegen',
    ],
    tip: 'Implement a clean AST and recursive-descent parser first, then add variables and closures.',
  },
  'Regex Engine': {
    domain: 'Compilers',
    difficulty: 2,
    math: ['Formal Language Theory & Set Operations'],
    dsa: [
      'Finite Automata (NFA / DFA) & State Graphs',
      'Syntax Trees & Thompson Construction',
    ],
    core: [
      'Regex Parsing & Concatenation/Kleene Star',
      'Linear-Time State Simulation vs Backtracking',
    ],
    tip: 'Study Thompson’s NFA construction so your matcher avoids catastrophic backtracking.',
  },
  'Search Engine': {
    domain: 'Compilers',
    difficulty: 2,
    math: ['TF-IDF Logarithmic Weighting & Cosine Similarity'],
    dsa: [
      'Inverted Indexes, Tries & Posting Lists',
      'Priority Queues (Top-K Ranking)',
    ],
    core: [
      'Tokenization, Stemming & Document Crawling',
      'Index Compression & Ranked Query Scoring',
    ],
    tip: 'Start with a clean inverted index mapping normalized terms to document IDs.',
  },
  Shell: {
    domain: 'Systems',
    difficulty: 2,
    math: ['Basic Arithmetic & Bitwise Signal/Status Masks'],
    dsa: ['Command Token Arrays & Pipeline Lists'],
    core: [
      'POSIX fork(), execve(), waitpid() & pipe()',
      'File Descriptor Redirection (dup2) & Signals',
    ],
    tip: 'Understand how `fork` duplicates file descriptors and why `cd`/`exit` must be built-ins.',
  },
  'Template Engine': {
    domain: 'Compilers',
    difficulty: 1,
    math: ['Basic Indexing'],
    dsa: ['Token Streams, Stacks & AST Nodes'],
    core: [
      'Lexing Delimiters ({{ }}, {% %})',
      'Context Variable Lookup & HTML Escaping',
    ],
    tip: 'Split text and control tags into tokens before compiling or evaluating templates.',
  },
  'Text Editor': {
    domain: 'App & CLI',
    difficulty: 2,
    math: ['Cursor/Viewport Offset Arithmetic'],
    dsa: ['Gap Buffers / Rope / Line Dynamic Arrays'],
    core: [
      'Terminal Raw Mode (termios) & VT100/ANSI Escapes',
      'Dirty-Line Rendering, Search & File Saving',
    ],
    tip: 'Get raw keyboard input and terminal restore on exit working cleanly as step one.',
  },
  'Visual Recognition System': {
    domain: 'AI & ML',
    difficulty: 3,
    math: ['Linear Algebra, Convolution Kernels & Probability'],
    dsa: ['2D/3D Pixel Tensors & Feature Vectors'],
    core: [
      'Image Preprocessing (Edge/Contour/Normalization)',
      'CNN / Feature Extraction & Classification',
    ],
    tip: 'Visualize intermediate image transforms (grayscale, thresholds, crops) while debugging.',
  },
  'Voxel Engine': {
    domain: 'Graphics & Game',
    difficulty: 3,
    math: ['3D Grid Coordinates, Matrix Projections & Raycasting'],
    dsa: ['3D Chunk Arrays, Octrees & Mesh Vertex Buffers'],
    core: [
      'Hidden Face Culling & Greedy Meshing',
      'OpenGL/GPU Rendering & Chunk Streaming',
    ],
    tip: 'Implement face culling per chunk early so frame rates stay smooth.',
  },
  'Web Browser': {
    domain: 'App & CLI',
    difficulty: 3,
    math: ['2D Box Model Geometry & Layout Arithmetic'],
    dsa: ['DOM Trees, CSS Selector Trees & Layout Box Trees'],
    core: [
      'HTML/CSS Tokenizing & Parsing',
      'Cascade/Style Resolution, Layout & 2D Painting',
    ],
    tip: 'Build the pipeline incrementally: HTML parser -> DOM -> Style -> Layout boxes -> Paint.',
  },
  'Web Server': {
    domain: 'Backend',
    difficulty: 2,
    math: ['Basic Byte Counting & Header Content-Length Math'],
    dsa: ['Hash Maps (Routes/Headers) & Thread/Connection Queues'],
    core: [
      'TCP Sockets (bind/listen/accept) & HTTP/1.1',
      'Request Parsing, Static File Serving & Concurrency',
    ],
    tip: 'Test raw HTTP requests with `curl -v` or `nc` before adding routing and concurrency.',
  },
  IoT: {
    domain: 'Embedded',
    difficulty: 2,
    math: ['Binary/Hex Arithmetic & Bitwise Register Flags'],
    dsa: ['Descriptor Tables, State Machines & Buffers'],
    core: [
      'AVR/MCU Registers, GPIO, Timers & Interrupts',
      'Low-Level Bus Protocols (USB / UART / SPI)',
    ],
    tip: 'Start with blinking an LED via direct port registers before tackling bus protocols.',
  },
  Keyboard: {
    domain: 'Embedded',
    difficulty: 2,
    math: ['Matrix Row/Column Scanning & Debounce Timing'],
    dsa: ['2D Keymap Matrices & Event Queues'],
    core: [
      'Switch Matrix Wiring, Diodes & Firmware',
      'USB HID Scan Codes & Hardware Assembly',
    ],
    tip: 'Verify diode orientation and matrix continuity before flashing keymap firmware.',
  },
  Uncategorized: {
    domain: 'Systems',
    difficulty: 2,
    math: ['Binary/Hex & Core Discrete Logic'],
    dsa: ['Hash Maps, Queues & Domain Data Structures'],
    core: ['Systems Programming & Protocol/Format Design'],
    tip: 'Break the specification into small, testable milestones before writing full features.',
  },
};

const PATTERN_RULES: PatternRule[] = [
  // Embedded / Hardware specific
  {
    match:
      /stm32|esp32|rp2040|rp2350|pico|avr|micro:bit|discovery|embassy|embedonomicon|rtic|arm cortex-m|arm assembly|arm stm32|riscv-bare-metal|programming-arm-from-scratch|bare-metal-tutorial|real-time os|stm32rtos|bare-metal-rtos|embedded network/i,
    intel: {
      domain: 'Embedded',
      math: ['Bitwise Register Masks & Clock/Baud Arithmetic'],
      dsa: ['Ring Buffers (UART/DMA) & Finite State Machines'],
      core: [
        'MMIO Registers, GPIO, Timers, Interrupts & DMA',
        'no_std / Bare-Metal Cross-Compilation',
      ],
      tip: 'Read the pinout and peripheral register map first; verify clocks before UART/SPI.',
    },
  },
  {
    match:
      /arm-assembly-programming|esp32-c3_button_driver|arm-stm32-bare-metal-examples|rp2350-riscv-asm-tutorial|arm-cortex-m-bare-metal-assembler/i,
    intel: {
      domain: 'Embedded',
      difficulty: 1,
    },
  },
  {
    match:
      /stm32rtos|bare-metal-rtos|build_your_own_realTime_os|stm32-from-scratch|rtic|osmium|embedded-network-programming/i,
    intel: {
      domain: 'Embedded',
      difficulty: 3,
    },
  },
  {
    match: /micrograd/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 1,
      math: ['Scalar Derivatives & Chain Rule'],
      dsa: ['Expression DAG (Directed Acyclic Graph)'],
      core: ['Forward Pass, Topological Sort & Reverse-Mode Autodiff'],
      tip: 'Start with a scalar Value node supporting `+`, `*`, and `tanh` before building MLPs.',
    },
  },
  {
    match: /llama2\.c|gaxler\/llama2\.rs/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 2,
      math: ['Matrix-Vector Multiply, RoPE, RMSNorm & Softmax'],
      dsa: ['Flat Weight Buffers & KV-Cache Arrays'],
      core: ['BPE Tokenizer, Single-File Transformer Forward Pass'],
      tip: 'Verify RoPE positional rotation and KV-cache indexing on a tiny stories model first.',
    },
  },
  {
    match:
      /ggml|llama\.cpp|whisper\.cpp|darknet|huggingface\/candle|tracel-ai\/burn|srush\/llama2\.rs/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 4,
      math: ['Quantization Math, SIMD Tensor Algebra & Attention'],
      dsa: ['Aligned Tensor Graphs, Memory Arenas & Kernel Schedules'],
      core: ['Quantized MatMul, Hardware Backends (CPU SIMD/CUDA/WGPU)'],
      tip: 'Study tensor memory strides and quantization block layouts before writing kernels.',
    },
  },
  {
    match: /8-bit computer|nand to tetris/i,
    intel: {
      domain: 'Embedded',
      difficulty: 3,
      math: ['Boolean Algebra & Two’s Complement Binary'],
      dsa: ['Finite State Machines & Instruction Tables'],
      core: [
        'Logic Gates, ALU, RAM, Program Counter & ISA',
        'From Hardware Gates up to Assembler/VM',
      ],
      tip: 'Master NAND/DFF building blocks first; every CPU component builds on them.',
    },
  },
  {
    match: /vr headset/i,
    intel: {
      domain: 'Embedded',
      difficulty: 4,
      math: ['Quaternions, IMU Sensor Fusion & 3D Optics'],
      dsa: ['Ring Buffers & Telemetry Packet Queues'],
      core: ['STM32 Firmware, IMU Sensors, Display & USB HID'],
      tip: 'Test IMU quaternion orientation math independently before integrating display optics.',
    },
  },
  // Specific Difficulty & Domain overrides
  {
    match:
      /asmtutor|nasmtutorial|assemblytutorials|simplebash|basic-shell|basic-c-projects|tic-tac-toe|snake-c|simple-snake-game-c|game of life|rust-grep|json_parser|command line apps in rust|writing a command line tool in rust|write a hash table|write a shell in c|shell workshop|discovery-mb2|discovery book|adventures in rust/i,
    intel: {
      difficulty: 1,
    },
  },
  {
    match: /assembly pacman|boot-snake|ping-pong in x86|x64-roadmap|learnasm/i,
    intel: {
      difficulty: 2,
    },
  },
  {
    match:
      /chess-engine|not-faizyab\/arbor|giorgix|instant-grep-rs|raft_kv|rill-json|software rasterizer|lwjg|cherno|simple-database-c/i,
    intel: {
      difficulty: 3,
    },
  },
  {
    match: /simple-database-c/i,
    intel: {
      domain: 'Backend',
      difficulty: 2,
    },
  },
  {
    match:
      /serenityos|redox-os|kernel-from-scratch|tdelabro\/kernel|ammasm|embedonomicon|rustonomicon/i,
    intel: {
      domain: 'Systems',
      difficulty: 4,
    },
  },
  {
    match: /smoltcp/i,
    intel: {
      domain: 'Backend',
      difficulty: 4,
    },
  },
  {
    match:
      /lolcat|cowsay|fortune|20 lines|30 lines|40 lines|in 11 lines|100 lines of go|160 lines|static site generator in 40/i,
    intel: {
      difficulty: 1,
      math: ['Basic Arithmetic'],
      dsa: ['Arrays & Simple String Splitting'],
      core: ['Standard I/O, Basic Parsing & Core Language Idioms'],
      tip: 'Great warm-up project: keep it minimal and focus on clean structure.',
    },
  },
  {
    match:
      /tinyrenderer|ray tracing in one weekend|rust-raytracer|rustraytracer|computer graphics from scratch/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 2,
      math: ['3D Vector Math, Dot/Cross Product & Barycentric Coords'],
      dsa: ['2D Image Buffers & Hit-Record Lists'],
      core: ['PPM Image Output, Camera Rays & Diffuse/Metal Shading'],
      tip: 'Verify your `Vec3` math unit tests and output a simple gradient image first.',
    },
  },
  {
    match: /physically based rendering|pbr-book|raytracingrust/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 4,
      math: [
        'Monte Carlo Integration, Radiometry & Spherical Coords',
        'Linear Algebra & BVH Geometry',
      ],
      dsa: ['Bounding Volume Hierarchy (BVH) & KD-Trees'],
      core: ['BRDF/BSDF Sampling, Importance Sampling & Multi-threading'],
      tip: 'Implement Ray Tracing in One Weekend first before tackling full PBR.',
    },
  },
  {
    match: /llm\.c|diffusion models|llm systems|transformer/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 4,
      math: [
        'Matrix Calculus, Softmax, LayerNorm & Attention Math',
        'Probability & Cross-Entropy Loss',
      ],
      dsa: ['Contiguous Tensor Buffers & BPE Token Dictionaries'],
      core: ['Multi-Head Self-Attention, Autograd & Memory Layout'],
      tip: 'Start with a tiny single-layer attention forward pass and compare tensors against PyTorch.',
    },
  },
  {
    match: /rag for document search|recommender|sms-spam|decision trees/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 1,
      math: ['Vector Cosine Similarity, Entropy & Probability'],
      dsa: ['Embeddings Arrays, Trees & Hash Maps'],
      core: ['Text Chunking, Feature Extraction & Evaluation Metrics'],
      tip: 'Build a clean baseline on a tiny dataset before tuning parameters.',
    },
  },
  {
    match: /neural network|slowtorch|neural-cpp|deep learning/i,
    intel: {
      domain: 'AI & ML',
      difficulty: 2,
      math: ['Linear Algebra (Matrix Multiply) & Chain Rule Derivatives'],
      dsa: ['2D Matrix/Tensor Arrays & Computation Graphs'],
      core: ['Forward Pass, Activation Functions & Backpropagation'],
      tip: 'Check matrix transpose dimensions carefully during backpropagation.',
    },
  },
  {
    match: /chip-?8|chip8/i,
    intel: {
      domain: 'Systems',
      difficulty: 1,
      math: ['Hexadecimal & Bitwise Masking/Shifting'],
      dsa: ['4KB Byte Array, 16-entry Stack & Opcode Table'],
      core: ['35-Opcode Fetch-Decode-Execute Cycle & 64x32 Display'],
      tip: 'CHIP-8 is the ideal first emulator—get the IBM logo ROM rendering first.',
    },
  },
  {
    match: /game ?boy|nes emulator|master system|risc-v emulator|cinoop|0dmg/i,
    intel: {
      domain: 'Systems',
      difficulty: 3,
      math: ['Hexadecimal, Bitwise Flags & Cycle-Accurate Timing'],
      dsa: ['Memory-Mapped Address Space & Interrupt Queues'],
      core: ['CPU Registers, PPU Scanline Rendering & Cartridge Mappers'],
      tip: 'Pass CPU instruction test ROMs (like Blargg/nestest) before implementing the PPU.',
    },
  },
  {
    match: /redis|kv store|key-value|bitcask|rustcask/i,
    intel: {
      domain: 'Backend',
      difficulty: 2,
      math: ['Byte Framing & TTL Timestamp Arithmetic'],
      dsa: ['Hash Tables, Append-Only Logs & In-Memory Keydir'],
      core: ['TCP Event Loops, RESP Protocol & Disk Compaction'],
      tip: 'Implement the RESP wire protocol parser and basic GET/SET before persistence.',
    },
  },
  {
    match:
      /lsm|sqlite|db_tutorial|tiny-?sqlite|b\+tree|sql database|time series|steeldb|kafka/i,
    intel: {
      domain: 'Backend',
      difficulty: 3,
      math: ['Fixed Page Alignment, Varint Encoding & Checksums'],
      dsa: ['B+Trees / LSM-Trees (MemTable, SSTable) & WAL Logs'],
      core: ['Disk Pager, Binary Serialization & Query Execution'],
      tip: 'Design your on-disk page/record binary format first and write hex-level tests.',
    },
  },
  {
    match:
      /load balancer|reverse proxy|mqtt|dns|cdn|chat service|cache|url shortening|synchronization/i,
    intel: {
      domain: 'Backend',
      difficulty: 2,
      math: ['Hashing / Round-Robin Modulo & Bitwise DNS Flags'],
      dsa: ['Connection Pools, Ring Buffers & Routing Hash Maps'],
      core: ['TCP/UDP Sockets, Non-Blocking I/O (epoll/tokio) & Proxying'],
      tip: 'Verify packet/header forwarding between a local client and echo upstream first.',
    },
  },
  {
    match: /tcp\/ip|network stack|vpn\/virtual switch/i,
    intel: {
      domain: 'Backend',
      difficulty: 3,
      math: ['16-bit Ones-Complement Checksum & Sequence Arithmetic'],
      dsa: ['Packet Ring Buffers, ARP Tables & State Machines'],
      core: ['TUN/TAP Devices, Ethernet/IP/TCP Framing & Handshake'],
      tip: 'Inspect your raw packets in Wireshark/tcpdump at every layer.',
    },
  },
  {
    match:
      /chibicc|llvm|kaleidoscope|c compiler|compiler from scratch|x86-64.*compiler|bf-x86|ammasm/i,
    intel: {
      domain: 'Compilers',
      difficulty: 4,
      math: ['Formal Grammars (CFG) & Stack Frame Offset Arithmetic'],
      dsa: ['AST, Control-Flow Graphs, Symbol Tables & Register Allocation'],
      core: ['Lexing, Parsing, Type Systems & Assembly/ELF Emission'],
      tip: 'Start by compiling arithmetic expressions directly to assembly, then add functions.',
    },
  },
  {
    match:
      /sectorlisp|brainfuck|jonesforth|lisp|lua|tiny compiler|tiny interpreter|clox|mal - make/i,
    intel: {
      domain: 'Compilers',
      difficulty: 2,
      math: ['Prefix/Infix Precedence & Stack Arithmetic'],
      dsa: ['Trees (AST), Stacks, Environments & Linked Cons Cells'],
      core: ['Tokenizer, Recursive Parser & Eval/Bytecode VM'],
      tip: 'Write a tiny evaluator for numbers and S-expressions before adding closures.',
    },
  },
  {
    match: /snake|pong|tetris|flappy|breakout|space invaders|sudoku/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 1,
      math: ['2D Grid Coordinates & Bounding-Box Collision'],
      dsa: ['2D Arrays, Queues (Snake Body) & State Enums'],
      core: ['Real-Time Input Polling, Frame Timing & Rendering'],
      tip: 'Get a moving rectangle with keyboard input working before adding scoring/levels.',
    },
  },
  {
    match:
      /roguelike|cave ?story|game engine|handmade hero|64k intro|skeletal animation|voxel/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 3,
      math: ['Linear Algebra, Matrices, Quaternions & Procedural Noise'],
      dsa: ['Entity-Component Arrays, BSP/Dungeon Graphs & Tilemaps'],
      core: ['Custom Rendering Pipeline, Asset Loading & Audio/Input'],
      tip: 'Keep rendering, physics, and game state cleanly decoupled from the start.',
    },
  },
  {
    match:
      /linux from scratch|baking pi|minimal 64-bit|solos|operating system|kernel|bootloader|1,000 lines/i,
    intel: {
      domain: 'Systems',
      difficulty: 4,
      math: ['Hex Addressing, Bitwise Page Flags & Memory Alignment'],
      dsa: ['Page Frame Bitmaps, Linked Task Lists & Ring Buffers'],
      core: ['Bootstrapping, GDT/IDT/MMU, Interrupts & Context Switching'],
      tip: 'Set up QEMU + GDB early so you can single-step boot assembly and inspect registers.',
    },
  },
  {
    match:
      /debugger|window manager|terminal emulator|video player|video encoding/i,
    intel: {
      domain: 'Systems',
      difficulty: 3,
      math: ['Coordinate Math, Frame Timing & Color-Space Conversion'],
      dsa: ['Scrollback Ring Buffers, Trees & Symbol/Breakpoint Maps'],
      core: ['Linux ptrace/DWARF, X11/PTYs or FFmpeg Frame Decoding'],
      tip: 'Build a minimal working loop (e.g., attach process or decode 1 frame) first.',
    },
  },
  {
    match: /too many linked lists|rustonomicon/i,
    intel: {
      domain: 'Systems',
      difficulty: 2,
      math: ['Pointer Alignment & Memory Layout Arithmetic'],
      dsa: ['Singly/Doubly Linked Lists & Ownership Graphs'],
      core: ['Rust Lifetimes, Variance, Raw Pointers & Unsafe Invariants'],
      tip: 'Draw pointer ownership and aliasing rules for every mutation.',
    },
  },
  {
    match:
      /ratatui|tui|todo|blog|mvc|adblocker|link checker|spell-checker|promise|module bundler|minipack/i,
    intel: {
      domain: 'App & CLI',
      difficulty: 1,
      math: ['Basic Indexing & State Transitions'],
      dsa: ['Dependency Graphs, Tries/Sets or Event Callback Queues'],
      core: ['UI State Loop, File/Network I/O & Modular Architecture'],
      tip: 'Nail the core state transition loop before polishing UI widgets or plugins.',
    },
  },
  {
    match: /text editor|kilo|hecto|web browser|browser engineering/i,
    intel: {
      domain: 'App & CLI',
      difficulty: 2,
      math: ['2D Viewport & Scroll/Box Offset Arithmetic'],
      dsa: ['Gap Buffers / Line Arrays or DOM/Layout Trees'],
      core: ['Raw Terminal I/O / HTML+CSS Rendering Pipeline'],
      tip: 'Build a read-only viewer first, then add editing/interaction incrementally.',
    },
  },
  // 6502 Assembly Progression (Beginner -> Expert)
  {
    match:
      /easy6502|easy 6502|learn6502|steve6502|8bitworkshop|6502-program-1/i,
    intel: {
      domain: 'Embedded',
      difficulty: 1,
      math: ['Hexadecimal ($00-$FF) & 8-bit Two’s Complement'],
      dsa: ['Zero-Page Pointers & Fixed Sprite/Tile Arrays'],
      core: [
        '6502 Registers (A, X, Y, SP, PC) & Addressing Modes',
        'Carry/Zero Status Flags & Memory-Mapped Screen/LED I/O',
      ],
      tip: 'Master Zero Page ($00-$FF) indexing and status flags (Z, C, N) before building games.',
    },
  },
  {
    match:
      /famicom\.party|nes-pong|nespong|c64-tutorial|eater\.net\/6502|6502 breadboard/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 2,
      math: ['8-bit Coordinate Arithmetic & Scanline/VBlank Timing'],
      dsa: ['OAM Sprite Tables & Controller Input Bitmasks'],
      core: [
        'ca65/asm6 Segment Layouts & Hardware Vector Tables',
        '6502 NMI VBlank Interrupts & PPU/VIA Hardware Registers',
      ],
      tip: 'Keep all PPU/graphics updates tightly inside the VBlank NMI window.',
    },
  },
  {
    match: /nes-development|haaspt\/nes-dev|sampaio23\/nesgame/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 3,
      math: ['Fixed-Point Physics & Nametable Tile Coordinate Math'],
      dsa: ['Metasprite Tables, RLE Map Compression & State Machines'],
      core: [
        'Scrolling Nametables, Split-Screen IRQ & Bank Switching',
        'Audio APU Channels & Frame-Budget Optimization in ca65',
      ],
      tip: 'Separate game logic from NMI rendering queues so frames never tear.',
    },
  },
  {
    match: /6502-nes-emulator/i,
    intel: {
      domain: 'Systems',
      difficulty: 3,
      math: ['Hex Opcode Decoding & BCD / Overflow Flag Logic'],
      dsa: ['64KB Flat Bus Dispatch Table & Cycle Lookup Tables'],
      core: ['6502 Fetch-Decode-Execute Cycle & PPU Framebuffer Rendering'],
      tip: 'Verify all 6502 addressing modes against nestest.nes golden logs first.',
    },
  },
  {
    match: /daniel5151\/anese/i,
    intel: {
      domain: 'Systems',
      difficulty: 4,
      math: ['Exact CPU/PPU Clock Ratios (3:1 NTSC) & Shift Register Math'],
      dsa: ['Mapper Bank Maps, Scanline Shift Registers & Ring Buffers'],
      core: [
        'Cycle-Accurate 6502 CPU, PPU Loopy Scrolling & APU Audio',
        'iNES Cartridge Mappers & Interrupt Edge Timing',
      ],
      tip: 'Test CPU, PPU NMI timing, and mapper banking independently using blargg test ROMs.',
    },
  },
  // RISC-V Assembly Progression
  {
    match:
      /riscv-hello-asm|riscv-assembly-introductory|github\.com\/riscv\/learn/i,
    intel: {
      domain: 'Systems',
      difficulty: 1,
      math: ['Hex Addressing & 32/64-bit Base-2/16 Arithmetic'],
      dsa: ['Calling Convention Registers (a0-a7, t0-t6) & Stack Frames'],
      core: [
        'RV32I/RV64I Load-Store ISA & Linker Scripts (_start at 0x80000000)',
        'QEMU virt Machine Bring-up & Basic UART / OpenSBI Calls',
      ],
      tip: 'Learn the RISC-V ABI register roles (ra, sp, s0-s11, a0-a7) early.',
    },
  },
  {
    match: /rvalp|riscv_snake|snake-sssembly-riscv|risc-vnake/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 2,
      math: ['2D Grid Offset Math & Timer Tick Arithmetic'],
      dsa: ['Circular Snake Segment Ring Buffers & MMIO Key Maps'],
      core: [
        'RISC-V Function Prologue/Epilogue & ECALL Syscalls',
        'Simulated Framebuffers / Timer & Keyboard Interrupts',
      ],
      tip: 'Preserve callee-saved registers (s0-s11) cleanly on the stack inside every subroutine.',
    },
  },
  {
    match: /0x00-uart|s094392\/riscv-bare-metal|risc-v-bare-metal-fake-kernel/i,
    intel: {
      domain: 'Embedded',
      difficulty: 2,
      math: ['Bitwise Baud Divisors, Bitmasks & Register Offsets'],
      dsa: ['Trap Vector Jump Tables & Circular UART TX/RX Buffers'],
      core: [
        'NS16550 UART MMIO, CSRs (mstatus, mtvec, mepc) & Trap Handlers',
        'Bare-Metal BSS Zeroing & Stack Initialization in .S',
      ],
      tip: 'Use CSR instructions carefully and inspect mtvec alignment rules before enabling traps.',
    },
  },
  {
    match: /riscv-bareboot|rcore-tutorial-v3/i,
    intel: {
      domain: 'Systems',
      difficulty: 4,
      math: ['Sv39 Multi-Level Page Table Bitfields & Alignment'],
      dsa: ['ELF64 Header Parsing, Frame Allocators & Scheduler Queues'],
      core: [
        'Machine/Supervisor/User Privilege Modes & OpenSBI Handoff',
        'Sv39 Virtual Memory MMU, Context Switch & Trap Frames',
      ],
      tip: 'Enable Sv39 paging only after identity-mapping kernel pages and trap vectors.',
    },
  },
  // ARM / ARM64 Assembly Progression
  {
    match: /arm64basicguide|exercism\/arm64-assembly|aarch64-playground/i,
    intel: {
      domain: 'Systems',
      difficulty: 1,
      math: ['Two’s Complement, Shift/Rotate & Condition Codes (NZCV)'],
      dsa: ['Array/Slice Indexing & Recursive Stack Frames'],
      core: [
        'AArch64 X0-X30 Registers, STP/LDP Stack Pairing & Branching',
        'Conditional Flags & Interactive Register Debugging',
      ],
      tip: 'Always keep the ARM64 stack pointer SP 16-byte aligned across function calls.',
    },
  },
  {
    match: /hellosilicon|arm64-book|coranac\.com\/tonc/i,
    intel: {
      domain: 'Systems',
      difficulty: 2,
      math: ['Fixed-Point Tile Math & Pointer Offset Arithmetic'],
      dsa: ['Register Calling Conventions & VRAM Tile/OAM Structs'],
      core: [
        'ARM/ARM64 ABI, Syscalls (svc #0) or GBA ARM7TDMI DMA/VRAM',
        'NEON SIMD / Thumb Mode Transitions & Linker Memory Sections',
      ],
      tip: 'Inspect disassembled machine code alongside registers to internalize addressing modes.',
    },
  },
  {
    match:
      /raspi3-tutorial|rpi4-osdev|raspberrypi-bare-metal-aarch64|bulbiboot|arm64-assembly-simulator/i,
    intel: {
      domain: 'Systems',
      difficulty: 3,
      math: ['Bitwise Translation Table Descriptors & Exception Syndromes'],
      dsa: ['Exception Vector Tables (VBAR_EL1) & Page Directories'],
      core: [
        'AArch64 Exception Levels (EL3 -> EL2 -> EL1 -> EL0) & MMU Setup',
        'PL011/Mini-UART Drivers, Mailbox GPU Framebuffer & GIC IRQ',
      ],
      tip: 'Drop cleanly from EL2 to EL1 in boot.S and configure VBAR_EL1 before enabling MMU.',
    },
  },
  {
    match: /aarch64os|arm64hypervisor|agu-z\/asm-http-server/i,
    intel: {
      domain: 'Systems',
      difficulty: 4,
      math: ['Stage-2 IPA Page Translation & Spinlock Atomic Memory Ordering'],
      dsa: ['Multi-Core VM Control Blocks, Poll/Socket Fd Tables & Schedulers'],
      core: [
        'EL2 Hypervisor Trap-and-Emulate, Multicore SMP Boot & GICv2',
        'Direct Darwin/Linux ARM64 Socket Syscalls without libc',
      ],
      tip: 'Use DSB/ISB memory barriers cleanly whenever changing translation tables or boot states.',
    },
  },
  // Extra x86 Projects (Beginner -> Expert)
  {
    match: /assembly-x86-tutorials/i,
    intel: {
      domain: 'Systems',
      difficulty: 1,
      math: ['Binary, Hex & Base Register Arithmetic'],
      dsa: ['Flat Memory Buffers & Loop Counters'],
      core: ['x86 NASM Syntax, Registers (EAX-EDX) & Linux Syscalls'],
      tip: 'Trace flags (ZF, CF, SF) step-by-step inside GDB or a TUI debugger.',
    },
  },
  {
    match:
      /lowlevelprogramming-university|basic-bootloader-assembly|hackingthebootsector|mostafaebrahimi\/calculator/i,
    intel: {
      domain: 'Systems',
      difficulty: 2,
      math: ['Segment:Offset 20-bit Real Mode Addressing (0x7C00) & BCD'],
      dsa: ['Operator/Digit Buffers & Real-Mode Stack Parsing'],
      core: ['16-bit Real Mode BIOS Interrupts (INT 0x10/0x13/0x16) & MBR'],
      tip: 'Always verify the 0xAA55 boot signature and zero DS/ES/SS segments at boot.',
    },
  },
  {
    match:
      /bootsectsnake|trisH0x2A\/snake-asm|asmsnake|pongloader|bootloader-pong|life512/i,
    intel: {
      domain: 'Graphics & Game',
      difficulty: 2,
      math: ['Bit-Packed Playfields, VRAM Offset (0xB800) & Cellular Rules'],
      dsa: ['In-Place Ring Coordinates & Tight Register State Packing'],
      core: ['VGA Text/Graphics Modes & 512-byte Sizecoding Optimization'],
      tip: 'Reuse BIOS register defaults and short jumps aggressively to stay under 512 bytes.',
    },
  },
  {
    match:
      /bootmine|x86_chess|sectorforth|forth86|woodrush\/sectorlisp|assilos|ghaiklor-os-gcc|pocketcraft512/i,
    intel: {
      domain: 'Systems',
      difficulty: 3,
      math: ['Fixed-Point Raymarching / Move Masks & Bitwise Cell Flags'],
      dsa: ['Forth Return/Data Stacks, Cons-Cell Heaps & GDT/IDT Descriptors'],
      core: [
        'Threaded Code VM / Protected-Mode Paging / Boot-Sector Engines',
        'Zero-Bloat x86 Opcode Tricks & Direct VGA Pixel Output',
      ],
      tip: 'Keep stack invariants crystal-clear and test each opcode path inside QEMU + Bochs.',
    },
  },
];

function clampDifficulty(level: number): DifficultyLevel {
  if (level <= 1) return 1;
  if (level >= 4) return 4;
  return level as DifficultyLevel;
}

export function enrichTutorial(
  title: string,
  url: string,
  topicName: string,
  languages: string[],
): EnrichedMeta {
  const base = TOPIC_DEFAULTS[topicName] ?? TOPIC_DEFAULTS.Uncategorized;
  const target = `${title} ${url}`;

  let domain: DomainGroup = base.domain;
  let difficulty: number = base.difficulty;
  let math = [...base.math];
  let dsa = [...base.dsa];
  let core = [...base.core];
  let tip = base.tip;

  for (const rule of PATTERN_RULES) {
    if (rule.match.test(target)) {
      if (rule.intel.domain) domain = rule.intel.domain;
      if (rule.intel.difficulty !== undefined)
        difficulty = rule.intel.difficulty;
      if (rule.intel.math) math = [...rule.intel.math];
      if (rule.intel.dsa) dsa = [...rule.intel.dsa];
      if (rule.intel.core) core = [...rule.intel.core];
      if (rule.intel.tip) tip = rule.intel.tip;
    }
  }

  // Calibrate difficulty for systems/low-level languages cleanly across all entries
  const hasAsm = languages.some((l) => /^assembly$/i.test(l));
  const hasC = languages.some((l) => /^c$/i.test(l));
  const hasCppOrRust = languages.some((l) => /^(c\+\+|rust)$/i.test(l));

  const isEasyStarter =
    /asmtutor|nasmtutorial|assemblytutorials|assembly-x86-tutorials|simplebash|basic-shell|basic-c-projects|tic-tac-toe|snake-c|simple-snake-game-c|game of life|rust-grep|json_parser|command line apps in rust|writing a command line tool in rust|write a hash table|write a shell in c|shell workshop|discovery-mb2|discovery book|adventures in rust|lolcat|cowsay|chip-?8|too many linked lists|ratatui|beginner|micrograd|arm-assembly-programming|esp32-c3_button_driver|arm-stm32-bare-metal-examples|rp2350-riscv-asm-tutorial|arm-cortex-m-bare-metal-assembler|easy6502|easy 6502|learn6502|steve6502|8bitworkshop|6502-program-1|riscv-hello-asm|riscv-assembly-introductory|github\.com\/riscv\/learn|arm64basicguide|exercism\/arm64-assembly|aarch64-playground/i.test(
      target,
    );

  if (hasAsm && !isEasyStarter) {
    // Intermediate/advanced assembly projects require registers, syscalls/BIOS, and manual memory
    difficulty = Math.max(difficulty, 2);
    if (
      /http|compiler|kernel|solos|tetris|sectorlisp|jonesforth|bf-x86|sectorforth|forth86|bootmine|x86_chess|raspi3|rpi4|aarch64|bulbiboot|riscv-bareboot|rcore|hypervisor|nes-dev|nesgame|nes-development|6502-nes-emulator|assilos|ghaiklor/i.test(
        title,
      )
    ) {
      difficulty = Math.max(difficulty, 3);
    }
    if (
      /http server|asmhttpd|asm-http-server|solos|64-bit x86 kernel|ring 0|aarch64os|hypervisor|pocketcraft512|rcore|anese/i.test(
        title,
      )
    ) {
      difficulty = 4;
    }
    if (!core.some((c) => /register|syscall|bios|nasm|assembly/i.test(c))) {
      core.push(
        'CPU Registers, Stack Frame & Direct Syscalls / BIOS Interrupts',
      );
    }
    if (!math.some((m) => /hex|binary|bitwise/i.test(m))) {
      math.unshift('Hexadecimal, Bitwise Ops & Memory Offset Arithmetic');
    }
  } else if (hasC && difficulty === 1 && !isEasyStarter) {
    // Non-starter C tutorials require manual memory & pointers
    difficulty = 2;
    if (!core.some((c) => /pointer|memory|malloc/i.test(c))) {
      core.push('Manual Memory Management (malloc/free) & Pointers');
    }
  } else if (
    hasCppOrRust &&
    /linux|os|kernel|llvm|pbr|64k|allocator|llm|serenity|redox|smoltcp|embedonomicon|rustonomicon/i.test(
      title,
    )
  ) {
    difficulty = Math.max(difficulty, 3);
  }

  // Adjust high-level rapid prototypes so Easy -> Hard spread stays honest
  if (
    languages.some((l) => /^(python|javascript|ruby|php|css)$/i.test(l)) &&
    /simple|miniature|tiniest|40 lines|30 lines|20 lines|160 lines|11 lines|beginner|basic/i.test(
      title,
    )
  ) {
    difficulty = 1;
  }

  const finalDifficulty = clampDifficulty(difficulty);

  return {
    domain,
    difficulty: finalDifficulty,
    difficultyLabel: DIFFICULTY_LABELS[finalDifficulty],
    prep: {
      math,
      dsa,
      core,
      tip,
    },
  };
}
