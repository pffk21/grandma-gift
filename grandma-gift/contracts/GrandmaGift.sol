// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract GrandmaGift {

    address public grandma;
    uint256 public totalDeposit;
    uint256 public giftAmount;

    struct Grandchild {
        uint256 birthday;
        bool withdrawn;
        bool exists;
    }

    mapping(address => Grandchild) public grandchildren;
    address[] public grandchildList;

    event Withdrawn(address indexed grandchild, uint256 amount);

    constructor() {
        grandma = msg.sender;
    }

    modifier onlyGrandma() {
        require(msg.sender == grandma, "Not grandma");
        _;
    }

    function setGrandchildren(
        address[] memory addrs,
        uint256[] memory birthdays
    ) public onlyGrandma {
        require(addrs.length == birthdays.length, "Length mismatch");

        for (uint i = 0; i < addrs.length; i++) {
            grandchildren[addrs[i]] = Grandchild({
                birthday: birthdays[i],
                withdrawn: false,
                exists: true
            });
            grandchildList.push(addrs[i]);
        }
    }

    function deposit() public payable onlyGrandma {
        require(grandchildList.length > 0, "No grandchildren");

        totalDeposit += msg.value;
        giftAmount = totalDeposit / grandchildList.length;
    }

    function withdraw() public {
        Grandchild storage g = grandchildren[msg.sender];

        require(g.exists, "Not a grandchild");
        require(!g.withdrawn, "Already withdrawn");
        require(block.timestamp >= g.birthday, "Too early");

        g.withdrawn = true;

        payable(msg.sender).transfer(giftAmount);

        emit Withdrawn(msg.sender, giftAmount);
    }
}
