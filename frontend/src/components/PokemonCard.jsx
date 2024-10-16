import React, { useState } from "react";
import { FaCaretSquareLeft, FaCaretSquareRight } from "react-icons/fa";
import { GiCardRandom } from "react-icons/gi";
import { CiCircleMinus, CiCirclePlus } from "react-icons/ci";
import "./styles/PokemonCard.css";
const PokeCard = function ({
    id,
    pokemon,
    handleNext,
    handlePrevious,
    handlePickRandom
}) {
    const { name, weight, species, sprites } = pokemon;
    const filtered = Object.keys(sprites).filter((key) => sprites[key] != null);

    const [imageNumber, setImageNumber] = useState(0);

    const nextImage = function () {
        if (imageNumber < filtered.length - 3) {
            setImageNumber((prev) => prev + 1);
        }
    };

    const prevImage = function () {
        if (imageNumber > 0) {
            setImageNumber((prev) => prev - 1);
        }
    };

    const handleButtons = function (ACTION) {
        setImageNumber(0);
        switch (ACTION) {
            case 1:
                handleNext();
                break;
            case 2:
                handlePrevious();
                break;
            case 3:
                handlePickRandom();
                break;
        }
    };

    return pokemon.species ? (
        <div className="PokeCard">
          <h1 className="PokeCard-Title">
            ID: {id} - {name}
          </h1>
          <h3 className="PokeCard-Statement">Species: {species.name}</h3>
          <h3 className="PokeCard-Statement">Sprite: {filtered[imageNumber]}</h3>
          <div className="PokeCard-Center">
            <span onClick={prevImage}>
              <FaCaretSquareLeft size={50} />
            </span>
            <div className="PokeCard-Image">
              <img
                className="PokeCard-Image-Inner"
                width="100px"
                height="100px"
                src={sprites[filtered[imageNumber]]}
                alt={filtered[imageNumber]}
              />
      
              <div className="btn_mas_menos_random">
                <span onClick={() => handleButtons(2)}>
                  <CiCircleMinus size={50} />
                </span>
                <span onClick={() => handleButtons(3)}>
                  <GiCardRandom size={50} />
                </span>
                <span onClick={() => handleButtons(1)}>
                  <CiCirclePlus size={50} />
                </span>
              </div>
            </div>
            <span onClick={nextImage}>
              <FaCaretSquareRight size={50} />
            </span>
          </div>
        </div>
      ) : (
        <div>Loading...</div>
      );
      

};

export default PokeCard;
