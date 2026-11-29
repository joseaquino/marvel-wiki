import React, { useState } from "react";

import style from "./LoadMoreBtn.module.scss";

const LoadMoreBtn = ({ loaderFunc }) => {
  const [loading, setLoadingState] = useState(false);

  const [failed, setFailed] = useState(false);
  const loadMoreItems = async () => {
    setLoadingState(true);
    setFailed(false);
    try {
      await loaderFunc();
    } catch {
      setFailed(true);
    } finally {
      setLoadingState(false);
    }
  };

  return (
    <div className={style.loadMoreBtnContainer}>
      <button
        className={
          loading ? `${style.loadMoreBtn} ${style.loading}` : style.loadMoreBtn
        }
        type="button"
        onClick={loadMoreItems}
        disabled={loading}
      >
        {loading ? (
          <div className={style.loader}>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        ) : (
          "Load more"
        )}
      </button>
      {failed && <p role="alert" className="catalog-alert">Could not load more. Try again.</p>}
    </div>
  );
};

export default LoadMoreBtn;
