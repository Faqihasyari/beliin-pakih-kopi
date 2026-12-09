// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title Beliin Pakih Kopi
/// @notice Tip jar sekaligus buku tamu on-chain di Sepolia Testnet
contract BeliinPakihKopi {
    // ------------------------------------------------------------------
    // Struktur Data
    // ------------------------------------------------------------------
    struct Memo {
        address from;
        uint256 timestamp;
        string name;
        string message;
        uint256 amount;
    }

    // ------------------------------------------------------------------
    // State Variables
    // ------------------------------------------------------------------
    address payable public owner;
    Memo[] private memos;

    // ------------------------------------------------------------------
    // Event
    // ------------------------------------------------------------------
    event NewMemo(
        address indexed from,
        uint256 timestamp,
        string name,
        string message,
        uint256 amount
    );

    // ------------------------------------------------------------------
    // Modifier
    // ------------------------------------------------------------------
    modifier onlyOwner() {
        require(msg.sender == owner, "Hanya pemilik yang dapat menarik saldo");
        _;
    }

    // ------------------------------------------------------------------
    // Constructor
    // ------------------------------------------------------------------
    constructor() {
        owner = payable(msg.sender);
    }

    // ------------------------------------------------------------------
    // Fungsi Write
    // ------------------------------------------------------------------

    /// @notice Kirim tip (ETH) beserta nama dan pesan dukungan
    /// @param _name Nama pengirim
    /// @param _message Pesan dukungan
    function beliKopi(string memory _name, string memory _message) public payable {
        require(msg.value > 0, "Nominal tip harus lebih dari 0");
        require(bytes(_name).length > 0, "Nama tidak boleh kosong");
        require(bytes(_message).length > 0, "Pesan tidak boleh kosong");

        memos.push(
            Memo({
                from: msg.sender,
                timestamp: block.timestamp,
                name: _name,
                message: _message,
                amount: msg.value
            })
        );

        emit NewMemo(msg.sender, block.timestamp, _name, _message, msg.value);
    }

    /// @notice Tarik seluruh saldo contract ke wallet owner
    function tarikSaldo() public onlyOwner {
        require(address(this).balance > 0, "Saldo contract kosong");

        (bool success, ) = owner.call{value: address(this).balance}("");
        require(success, "Transfer gagal");
    }

    // ------------------------------------------------------------------
    // Fungsi Read
    // ------------------------------------------------------------------

    /// @notice Ambil seluruh riwayat buku tamu
    function getMemos() public view returns (Memo[] memory) {
        return memos;
    }
}
