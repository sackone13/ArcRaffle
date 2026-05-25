// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcRaffle {
    struct Raffle {
        address creator;
        string title;
        uint256 ticketPrice;
        uint256 maxTickets;
        uint256 endAt;
        address[] participants;
        address winner;
        bool drawn;
        uint256 createdAt;
    }

    mapping(uint256 => Raffle) public raffles;
    mapping(address => uint256[]) public myRaffles;
    uint256 public totalRaffles;

    event Created(uint256 indexed id, address indexed creator, uint256 ticketPrice, uint256 maxTickets);
    event Entered(uint256 indexed id, address indexed participant);
    event Winner(uint256 indexed id, address indexed winner, uint256 prize);

    function create(string calldata title, uint256 ticketPrice, uint256 maxTickets, uint256 endAt) external returns (uint256 id) {
        require(endAt > block.timestamp, "End must be future");
        require(maxTickets > 1, "Need >1 tickets");
        id = totalRaffles++;
        Raffle storage r = raffles[id];
        r.creator = msg.sender;
        r.title = title;
        r.ticketPrice = ticketPrice;
        r.maxTickets = maxTickets;
        r.endAt = endAt;
        r.createdAt = block.timestamp;
        myRaffles[msg.sender].push(id);
        emit Created(id, msg.sender, ticketPrice, maxTickets);
    }

    function enter(uint256 id) external payable {
        Raffle storage r = raffles[id];
        require(msg.value == r.ticketPrice, "Wrong price");
        require(!r.drawn, "Already drawn");
        require(block.timestamp < r.endAt, "Ended");
        require(r.participants.length < r.maxTickets, "Full");
        r.participants.push(msg.sender);
        emit Entered(id, msg.sender);
    }

    function draw(uint256 id) external {
        Raffle storage r = raffles[id];
        require(msg.sender == r.creator, "Not creator");
        require(!r.drawn, "Already drawn");
        require(block.timestamp >= r.endAt || r.participants.length == r.maxTickets, "Not ready");
        require(r.participants.length > 0, "No participants");
        uint256 winIdx = uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, r.participants.length))) % r.participants.length;
        r.winner = r.participants[winIdx];
        r.drawn = true;
        uint256 prize = r.ticketPrice * r.participants.length;
        payable(r.winner).transfer(prize);
        emit Winner(id, r.winner, prize);
    }

    function getRaffle(uint256 id) external view returns (address creator, string memory title, uint256 ticketPrice, uint256 maxTickets, uint256 endAt, uint256 participantCount, address winner, bool drawn) {
        Raffle storage r = raffles[id];
        return (r.creator, r.title, r.ticketPrice, r.maxTickets, r.endAt, r.participants.length, r.winner, r.drawn);
    }
    function getMyRaffles() external view returns (uint256[] memory) { return myRaffles[msg.sender]; }
}
