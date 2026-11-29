import React from "react";
import { useRouter } from "next/router";

import SortAlphaDownIcon from "../../icons/SortAlphaDown";
import SortAlphaUpIcon from "../../icons/SortAlphaUp";
import ExpandableBtn from "../expandableBtn";


const SortingBtn = () => {
  const router = useRouter();
  const sorting = router.query.sort ? router.query.sort : "down";

  const changeSorting = () => {
    let query = {
      ...router.query,
      sort: sorting === "down" ? "up" : "down",
    };

    router.push({ pathname: router.pathname, query });
  };

  return (
    <ExpandableBtn
      hoverWidth="154px"
      text={sorting === "down" ? "Sort A-Z" : "Sort Z-A"}
      icon={sorting === "down" ? SortAlphaDownIcon : SortAlphaUpIcon}
      action={changeSorting}
    />
  );
};

export default SortingBtn;
