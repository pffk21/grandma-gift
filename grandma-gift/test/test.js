const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("GrandmaGift", function () {

  async function deployFixture() {
    const [grandma, g1, g2, g3, stranger] = await ethers.getSigners();

    const Contract = await ethers.getContractFactory("GrandmaGift");
    const contract = await Contract.deploy();
    await contract.deployed();

    const block = await ethers.provider.getBlock("latest");
    const now = block.timestamp;

    const b1 = now + 10 * 24 * 60 * 60;
    const b2 = now + 20 * 24 * 60 * 60;
    const b3 = now + 30 * 24 * 60 * 60;

    return { contract, grandma, g1, g2, g3, stranger, b1, b2, b3 };
  }

  it("Grandma can set grandchildren and deposit ETH", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    const gift = await contract.giftAmount();
    expect(gift).to.equal(ethers.utils.parseEther("1"));
  });

  it("Gift is correctly divided between grandchildren", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("6")
    });

    const gift = await contract.giftAmount();
    expect(gift).to.equal(ethers.utils.parseEther("2"));
  });

  it("Successful withdrawal on birthday", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    await ethers.provider.send("evm_setNextBlockTimestamp", [b1]);
    await ethers.provider.send("evm_mine");

    await expect(contract.connect(g1).withdraw())
      .to.emit(contract, "Withdrawn")
      .withArgs(g1.address, ethers.utils.parseEther("1"));
  });

  it("Successful withdrawal after birthday", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    await ethers.provider.send("evm_setNextBlockTimestamp", [b1 + 1000]);
    await ethers.provider.send("evm_mine");

    await expect(contract.connect(g1).withdraw())
      .to.emit(contract, "Withdrawn");
  });

  it("Cannot withdraw before birthday", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    await expect(contract.connect(g1).withdraw())
      .to.be.revertedWith("Too early");
  });

  it("Cannot withdraw twice", async function () {
    const { contract, grandma, g1, g2, g3, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    await ethers.provider.send("evm_setNextBlockTimestamp", [b1]);
    await ethers.provider.send("evm_mine");

    await contract.connect(g1).withdraw();

    await expect(contract.connect(g1).withdraw())
      .to.be.revertedWith("Already withdrawn");
  });

  it("Stranger cannot withdraw", async function () {
    const { contract, grandma, g1, g2, g3, stranger, b1, b2, b3 } = await deployFixture();

    await contract.connect(grandma).setGrandchildren(
      [g1.address, g2.address, g3.address],
      [b1, b2, b3]
    );

    await contract.connect(grandma).deposit({
      value: ethers.utils.parseEther("3")
    });

    await expect(contract.connect(stranger).withdraw())
      .to.be.revertedWith("Not a grandchild");
  });

});
