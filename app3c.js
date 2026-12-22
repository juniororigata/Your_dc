    /* ================= Quem somos =================
       Folha discreta do criador, aberta pelo item "Quem somos" no fim
       da aba Geral das Configurações: foto do LinkedIn, nome completo
       e o link do perfil. Nenhum dado do app é tocado. */
    function openQuemSomos(){
      var html = sheetHead("Quem somos") + '<div class="quem-box">'
        + '<img class="quem-photo" src="data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAMCAgMCAgMDAwMEAwMEBQgFBQQEBQoHBwYIDAoMDAsKCwsNDhIQDQ4RDgsLEBYQERMUFRUVDA8XGBYUGBIUFRT/2wBDAQMEBAUEBQkFBQkUDQsNFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBQUFBT/wgARCADIAMgDASIAAhEBAxEB/8QAHAAAAQUBAQEAAAAAAAAAAAAABQADBAYHAggB/8QAGgEAAgMBAQAAAAAAAAAAAAAAAwQBAgUABv/aAAwDAQACEAMQAAAB88OWkDE8Hx5OJ9CZjqdEHYLcM30Lfwy8El2O+X4vYLTk6+fk9apyztOg3EA3n6XYcV9iOpY9T/SeaJu4rHJRBECDZkKw+l8XR6Gx/wBPec6FblxnrdrkOtladW/U3iz2J0lK5aBQ75PY+ZiOxVaRqeM3pWXzAbQx6j6u87fbU9b5fkjdJ6gPQbWjBLADuLlNq9Pc+Cb3RFy4Y419vJI7U5HSA9P+YNgr3pFqR8ATIoVmxYGncc31jJakPRrXWbDrIslEfyAzw1yaEIrS4kgdOhTUYpCaX9wxJ7mYx5Tg6FnZ+dJiNT7sitgd2e9kyKZdQECU/Sqiu8H8/b3U6NUl+pyDLsjpA1vNr7jsa45T6cobgfOhXH2ulpIe2fuJWGKGsN1+bFsD1m4vIOZjQN/89DJs24eUvV4SthzuPzM2vhbmpr53WtCyE67MJpxnNbci2S8OxbSylpVSFY6tr4zScTil7LOVb3HjX4Qgj5L0903Gtw8h+35JWBmmjO9RBGcDZ5wMjC9Hk0ubwNz3L8Aga5hb+bcaPWakolmqN91sawBjtCztaABlx9/zUhSESpkCme7r0BhdlwNb1zjt8wl9DNttx21ga9S+ey9B2MviS0ceBT7EBPdOdaaLrOTpX3N7REKKvWBxGCIBWdBIF7N9mGLUtRwgg2b81vuOoi+h1DnBtJP5O5qgC3iu8BHlLbZs40ZgIByUOJDjMwdS31t9meZXTNLfJS7nvjTfMc8m1Xhs+BY/L+i7g9gdzDsROr2Mk9Z1d6FWsGRLuGLqTS1xzDVzjYuRH10+SQXsV5Ydh6OHGnuJj4w8unhzpjuZXarLNr77ytOo1uzVdhOLa6dYFyvVmeMra9uXEXhegkUqUd9N5gOQqJBoXc5skSq+feWA88R4oCmor4u0Pio0hcvKLIlbuEMApqEq52uoMwy4ixIOAyZbcA2JAwtAKL4drVg9BmRAtiiRLajy7Q/0Pr1J5Qc4g3N4L9PLDSr301OElapcC8CWJFBvxcp77cANpzNWYMqEQ6Bt6MT0VuiDABgVnngyRxNjnYtZhtTOQkaLiDF6me+udFbnn6oltD0qQhVklyhWksx43eks/Qz8SkZSfc0trOFQ0q2a7StVcpUtz8StH0wkUZ7hLTW+wEgWBpJBn//EACoQAAEEAgIBBAEEAwEAAAAAAAMAAQIEBRESEwYUISIxEAcVIzIWJDNB/9oACAEBAAEFAumCYA01caxlSs9nGeM4Y4v1Ew9DGEo47HTuwwnj+2wmCdZTxqiTGeRftOPpzjF3DRJYTYuMWJj21DQCY0OIyteHj2NX+LQJZv8Aj8MfXeoBTrBix3Driy4xWfoehvxUWQfhPxyz2C/VNv5MWflRFkRSQ7MjRd3qDYR8rcpeJn7rVWIBkH7zgrNb2wuSLi7464yD6IRXnHtXdE+jx062vM6HOEIqLKK8UtL9UH5Lw621e/CA2jxbXkEJPhPGsTCjRMFXK/bC7CFQcrUiy1trQukvh+Re/wCPPN15vLYHRXRm3F/tZKo1mkYPSWKZYKz02/1DL2xoWXp28URiUuKyrtDGUJcKjtIiukgGvEMs3ey5wViQn2K1X7x1ikpCe+XcrEiJ5Kctu/0aOpRdaXk9L011M6rk6y+Xn7q8PvwW36nH9aLWYwpWg4uP+QCsSzbT9HjZcnLg4mIamOrCaJ7PInyHPalNb91YZf8Aq8tpd9T8M+llj9taC8Cvenu81yWWxwWyOXsFPbLCRMV/xLS67AMizs8k7tFH1E4JKU1H8HUI7dWweoq3QvXs/iVL1OHHFYg3o71SXYB4rJVfUU2xQIBsTFWHkrJpW8GN6z3yRlKf2f8AqSPCYn/Dfgr7eDabimivL6Pp7n48Orxt1yV5VTRdeLX/AFeL5MndlNukl6nXsPdfsY/JCjKVeZPcs9vbgge6aC4qTJo7k67oruZeT0/3GsXGHCng8V4J/TzSl0ZJnXgd94k3JbV6HJsmSTCJVYYbYTWVbj1MWek0uTn/AKY4HN3BpONTEptwT+6pZ+UhCzvt/kQ4oGVqW5FwtOy2JxEMZLy2h6vCbXjlt6mWgRiDfS8r8j4Fx/k45RhKBllrwhyvW3IV3ebsyLuT4WHIhAL07M1lmgiy3KLbVQLxUysKJrKHfccsZn7MrRskOtD9wCcZvCjOr2Iu4psBkIZDF+R+SCrQJvvyHxQsubGr0M8sCziJ13DjtNKo8lZh0rxeHIp20iy4taJzd/eUGU5RBGxZ5PMryWPxxr5fH/E4Um82r8z2rURNTzdimbBRs2cXlzw8exB5cbLN2zl/sZG3VIEuHyksdaPRjYXoxiHcJ0xsS7CeKD+Vx4ia3eiV5zUW27NprNnkpz2mXgdgDwX6gWnrxIVyP+nVWgZWLMKoslkp5VBJ3ylJx1qrNAtmvE8ZVnATDZ0IcVa8kdxnsWbJ2DJnx9uVVXbxrSYcmfg8mhHivtEnt2baELaxdqWNtwzInp+b5B8gWtV5rH2Z4e7YyBr0iPwuBk37gEPIBY9Vqb/y2QQtRx4JI+owgL24sygJtEi3JgsupdTaYHy1tBByUBtFTHtUCkk+c95VvmhWGZhl6mtk4X6kmJKtP+HJQ1ak6ZnaMNRk8eaeWkw9qMtrjydm9k7plCPuP2blxZtFRBcZ5ErlYQ2BR9V0PWuRaU7zxlhjd2SA3AdqLPJ/knnpoCeQ+M5LXFyzaLQk00zaX0pT2ojd3I6+kJ+SI7CGM3Bh232w4Wlfk04WfZbdkABrRMZ40Wiu5yIjbhpuRvgP6RCNFHtqEJFcIWEzvpPuaaOl/WMG5SksWFpLJu43hZZkxIybEk+N+bbtS3OnUc74wjY+4QjQGK5EpZElBR4yXOMLVi1xZhzKmrR20GGz7XX+GijS2ou0W9O7zYfAFovueLMoleL4uzLpuWJam+3x1frplhtrd15+Pyq6w9PI90dbcouWSYMik4ab6/Apc5yiuOkY7Qbt2neU0MDczq23JF9lJYmXEduXy3p8VhzXsPaxtgKufCgEbPjXF1Tc0oPEjGm09tva0rBeLY8myzMzI1jad3k8B7QwsyaLcbG2extHl7uqUuIjS3PD42WTuwJGA8naj1F/lW+EDCaSE3GfFitF3ghzZ3MRoxtWtvjycXecpLg7oYFAXFOivpWJc2MTSO+3VYDNS8fxEMtfCAFAWRzNcMYZCZclbfqyk57HZdoicTFG3KE+O17Be7f7pfb48e5MNmTRTR0nTMi2IujHZkefJTdQbcjN1UcNabG0cj5D2wovqcGZr1vZK9G1zgcjWgMaLItr3naLJTaZU1VNXiyx8WaXFa0nTe6nLSt8WiVo9cpJ1RrOYuRhqtPcWd1jJf7VsfRZg3fSCf05Ks2sFk7cf/eS2nm6dpOsZHU07/h30jER3ZondS/GPsziTI1ZwrzZTjxeh/2yIWMITEFRF0zDKmQMvWEZergvUDT2Irtd18nWNf5/j6RSIk9v/8QAJhEAAgIBAwUAAgMBAAAAAAAAAAECAxEEEiEQEyIxQSBRBSNCMv/aAAgBAwEBPwHo/RqnZGfiVOxvkqonP0Wabtk4/COmw+GKGOj/ABismBePoslxhE44eCInyYH+K6VyzyyxYaZbXFR3IXB96Mbx+Wnl8Jx3oc/HYM+mCfHSWqjH2xaqH7Ivd0iO1VeTKbY2x3RNRJJHshzaokqjUS8sLpWp6qWfhTo1jyL7Vp6nP9Gn1Vt3+RS2rkssc3llU3DGGVQhqI5+ltUKYbmaWW7UJmsvVccRM55fTSaNQRs4Lq43rtP6KqNMMInb3HhE3gl7TRRq5VJuJPVWWrzYptPI7W/ZuMmMF1+zhGm870y6Xek0vgq2mXR28C5QvX5Xz7ccmN/JGXZe8pI1NrJqYc5FwSWcCwhyyZPfT+Sl/Z20VlizErjgUqnDCZfZzx+xwz6JPoo8CRhI3E5u2bmytCrdiwiMcFskk0iXwTwhkYOTGlGODcN56QiQiVQfalI5H/2bc8El/kWEZ/RL11SIdKZtxcRot4msC5F5ezYjCJ+uken/xAAmEQACAgEDBAEFAQAAAAAAAAAAAQIDEQQSIRATMUEiBSAjMlEz/9oACAECAQE/AekfJpa42VllcUmWWxj5IXbyLHqklhxHduzhefsXT2SeDI+SCxyyD4yS5MdEbTPWSyujj6RDwyEpN4f2xjx1fRln9IS2s287unoyQW54EiOgm14Hopr0TjtF4JEKpXPaicJ0S2sry/PRrFbkKRRDC3MwTcKUar6h8vgaap6u9Qfs1Whp0y5kOO94iU0RqjhF1e7LwWOVLw/BVKVstqNRHbQ0jSU9x5fXXa52PCN2WaWcqJd5eids9RPLKNN2Vul5ILKaILhxZdoo2TUX4I6Out/AdWVgVC9HbNrM5NPpu5yzURVencSiPYim/ZK6O0on3FlHjI/Iz2JYG+lNfclgz2/iP862GpZOzHB9Ps4aY2QeE8jcpeBQ2+Tk8I4Pptf497LiqTUy6eWPfuNNTiOH/CNuF8iEVz0c/lgk0jduO2yNaqgoouZ3O28snPJp625qT8Fflko5YidyhHkhJznk2ZIwSMlk2TlktlmaRwR/zTN+1p/0g8rcOTHFeyr90YGORcMtSzkiUc1PI+MD+D4N7M5Kv3XSbGz/xAA5EAABAwEGAwQIBQQDAAAAAAABAAIDEQQQEiExQSJRYRMgMnEFQlJigZGhwTAzcoKxFNHh8BUjY//aAAgBAQAGPwLwD5LwD5L8tvyTRJAx7eoXF6Os5/YrB/S2SKDFjxYG66J+KCyMimYyZhlZ4QdfquJsUp/8rPkqs9Ddt5tA/hWl8XoaCzFrC4PGZyzTBBYLKbRaG4hQV7MLJoA8lwRcPOi4qVWVED2bHU2c2qD+xhik0dH2dT9AsvR0sh92AgfVV/42OCHA/wDMw604d1B2sdnLjkezOJflN+S/Kb8lRsbQfJaBaBPaBw3gpi9G+T/srHJlWCUwOLtmuzH1xKvbMB92PNUx2h/6WOKklfZbQY2tJcXCgosETS92HLyQdaaBo9VYWjCOV5ITHsldEDk8tOya6pkBFQXGqyYPkrL+o94TN7mGq9GHo/7J8bg17ZGeFwqCRn/f5rgAAPs5L+6t3Zt4zEU1zRWSQYi5VWiLpDRHDHVt9mJ8UY7I/C6zfqPee1Oadrx1Xo3yf9lFM3WNwcmYcw3hHlt9KXWs60id/CiHuhckUXTGlnYhEzCKeqFoveGib2cjmjcAr8x3zXE4nvUROxva5ejz0d9rmtrmG4T+3/Bb8lqnsPrAhBlodhcwUoqR5NPNdpXJYC9zc65IvjYyAHVU1N1NnfRFHv8AaDUdyyj2cX2ufGdDR9PofofpfLbJmCRr2ilRoqWOLBZ26y04fgmtcOPCsxmFiY4ORuqdE8NNRVHvyM6J7Ot8848Vne2v6T/ml0Mh8IPF5aFMJzNKHz/0XSMNVG0N4W+Fuyd2u+gUnYija60T5ZCAX7LW8hH8DGBkb7fC/wAEgDT8ap8TxR7DhN0deJwA+YyP8fW9zDtohLOzE6PNp5KYzNEUOGoeV/1Yi3nSixSO4q3hyPe1u4BxLNhWYorZ+37ptoA4bQ2v7hkft87pIK74gPPI/XDfjGoQLQX+6N1LaLa3+old4YQcmrFIAyvqt2WG6tzj3gSc1mswsJaF4QpsGj6KRwHHAe0Hlv8A70ugNcIccFfNNfsRVaoWCyO4nfmSDYclHDaHUeRUOOnxVXULVRpCOd4CkHT8GoTBmQoe0yc8VTm4mOY4YSKomy2mOYcnZLHaIHMb7YzChlrUubU0Rs9mOKZxwl49Tn8U551wUUcYHEWiqbHE/HGBQhNnilxNd9PNUOZK5rouqnr7IuPdNwbG2qbJKKvVhwjQP+yLRTqVigNDooX22IMnI0IzPUq1TQnA4tOBvvKzCuWnzBR5J2Vaig6LCRXqEOI9icn0/lYjKSDpQI5fNEn4C60fpCq4qjT38BA7S6yU3xfa6Z72YrfHmMezeYRkkdRoTXyOytGKjPZbsmNf4mjCejmp5HkhzKLdyE6N6Y2XFJKw4Q1utEezszegrUovkzr6qrSoUhZuERsq99jxomy4tlZuQxfZVOiitcOsfib7Tdwsc7uI+qPCPJQQ7RMKfTLFHXzUgKasuSNdaZKRrjo6h6qg3Wdx/C7MuyGyh6VQGgGp5ICShcAWdCgWOxRey7ZOl1a4aoEahh/ldS5Mc3bZVCruppNifssR+AVBmVV2ac7b8Cqa4LHHqmV1C4jglfmDlQjksL4/gjSpBGm6dWlSgDu05Ijqsay2RTSdhk3qs+EdFQLDXNYRtfldS6io4LJVQ5It4XBU1HW4Mja6R52C/qp5AHsBIjbntub+Sio+rpKDyuzXDrd179XLPS6o1Uhqi6gz6LJE+qFG4ZMPC5Pc7wgZoDwY82HmuIfFHZNjeRTCXVVGrM3ZXZ30uoqbrC9cN05GHKhzQJAo7kbm1FC7NFGSvEW4D5qzzDxCv8oNk8YXBTyKjOHIMzqi9woNhfVOvoL63Z3znyvgtBkrK+po7zRxR0opWe8oYzoWKjqtI9YJvrkZ4gsVaHQA92S7Lu69yT4XMjoezrWR3IINZQMAoAFgNMTtFJF0qPmmN5NCepIjkCtaOC4r8k/r+HI525CLZK9ixuJ1FgiY2GMcskDGRLK/w4SsUrsTsBTHDRB4WPQAIc9VS7FioFRvhud3tVreFTmsRtDIu1OI4W1f/ZOZEw1OXazHE74bBNyrQEoO9R2X2UMm44SnMdyqo2khleI1OyzIXC3EshRcRvf3slWua1uHJAXx/JU2Lq+Sc72s/jujVSSnU6dAgUe6/wAvwmsbum4t7wg8eIKbB6xq1cTS3mSqxOqqPYVvdosgtU/Pbvf/xAAmEAEAAgIBBAEFAQEBAAAAAAABABEhMUEQUWFxgZGhsdHwwfHh/9oACAEBAAE/IUGJEz4H1Tg4WV02mUhxoEwxv6zJCo4DgerHxMoa/lgJxSclwzLzMlOXcGMdtfJTaUF9pYIBbvucJQyvEh7HDio2aHdYPsjVEwKD4NEoeNMxD8BlrzyULmOwVdeUMrggorgRezII/wCNLv1QaCTiGXx1fDN64lUGCKRHssr8fglIuFLfqp/MdVDnEfipaBJYVzdp+IaPqDsNErRtuTKexKBHViVEu91F/eVJb5lGwkFh+Zbsb3IBQK/WTOPImcl9AkL710auihHpLkvcRNXY1w80Eg1SRXIfEcClxWVyiLgTeM/a5ToBRnPEwxqFDiDg7xCbhZyzeyKpw5GHcaR8T7V0f8f0RdVFVISldoYiHqVNo6ZtuIu/aHVdXzTdQvW89938tS0Q5k6DecxZrF8TZFIz819ZyXKceAlsCPIewjixfJLw1kU7nIwG9zFKV5wfQ6tuY+gC1M9xKGBRWnEqkqZ0HMdMEtn1REb/ADpUfaRluHvw74sqCbEZ3ZiVIPpJb7ZgmPRdGK+n/Zk/2jK/qUw+eVVqd7bivymGeGukY5nFzBA6KAI6g30VtN4OhbhwHp/osuUvDBQGywVXuUy6hmzVd0tKUOvEq24TNEdPnNOuiXOp8Msx8QM9DdNJeIuum5m1Uc2KghO2d3tH+eZdDXVRp3/4LHbWpu43+Uz4ah3gVeMMNC19h8SyAI2VcyBuy2JuglfBFm3qOsYsjhnY3iUsGXoWYTpxGaprpG8wYr7i/sBfxv4lz4x8jTK2WlLB/g7ps4jfXaPpCz8Q0mw24UdZCoYt77TofrKb6Uo6DB9pcBsxLMcxXiYygi2RVidkMClbkMa/GjeT2IvqyxdXT/ByimIGuHgf4HQL9ylLu+oPFM8nhLOauwLghZiCjwO0XMqZeYyKO30OoamfUWAK56CqGOEmhIFlfExwF7TkG/Zf7jWMNueB+iPQE+Zlo0H4afiFjAssQPlFz6VxDYfyyx9u6A0W4Yxcg3G1VVkp3owoaqVDzAIMAiuAnBWwDqWAqsTKty/KwetJL3WqqbkmPRX7gxK6hkSknnAlc+lkpQbuPrkpNMraXZ9bPidhmmYad9vUu0Sj22/7BWqM/wAH3mAJEuHvTxO8Nu67QJbwIDOxzFFChzASG+Ib/wCCwtZZmWvUa/vL1cZ3FCWd1BRbMxU4DfEi1j5JqO6Xkz45mYPKiHAcL2lCbNl5WidqVYGhc15cj7S7vO4S27Cj6XPMgNFRlowsAQ4XyT6zEEveANBcHsXLP4jliIgEUQZnp2WjpzFe5mxKV3MYaKk5xnbiOCtFyE4e97fU+9e74I4ndacaQfDfuOJfucD8wA1ezi+Yf1yWxvkI60ph7wqaIV+ReCL3siTyV+EJYa/DFGUCYiiLGcMyqvcXcjjUbZ0C8Y2SXzFqLdLmCKOkK9EZ8LHROsgpsbCmv25mftl8ssA2fZahkMtV942FzUbLgCChrc7M0MKyuHmYarSVSYbpQXnEHQI7iBOIppKMIXZjLOoYQRVSwrijan8ErxFfYd4XONbhRQ8PiXlPrI+I/uOBoKGo6d3L8JRb6CLuyt7pe2VcspXOPGQp7QX94io38E+smW1MM+CPwFgm5K4SEYmGWDBItJ6h4tzFBPSV3q+a+G8PCyvMWtIWl4s7eTt2j3yQ2eL/AHGoLguwjLKq29X0QG06KhuaWxKUmRgVcncWVYnz8EBoqzOdzc5f2eiUhcIsCyspDKIgQ/cuWnHtPyoloaLFvaZpni/ow2u0aFdemcVTtmaQYBbHH+jxh6gDinkhMTQuneYniPV22bdHr1ErXaB5YgaJ5dpdW23cQhtD95Y8QYdkzc2lhg7RAZcGA5l2Kig1EqUi5sOQwOw7Rk0Yl8zKfPePL81N2IbdoEHFU0OzD+B4aje3rLFBGuOP3KQr7XLFepiKXzMSTFjbMM7dLMvUFgUGBKJFUOO8zqsm5S0gCknoHshasZ1yWP2la7z/AMzGH8RMFdX40h4V9yVZX2UsdWXhx/0nC0A7QxA1Gh5h3ahj7EsKjZmWAzFK5hCLhYMTMpcGdR5mFM/+oC/cKKbMwuYKOrLBk8EVDewb9S1o1uXzWf7xBS1X5mCdBAvKxHbgB0jwXMSAoUsvQmavB+egIK6Js5UqRm9MbyFRtuBCudo2/wCpdPExHICY55V6LSAcRHYouXGWM71fmbS1RrfaZ4WrZ6mHFcv1/wBiBehsmLQ1zzPcOIizLoUV/IJ3ScoiLmAJtRKeITd4zRh9M1FaGfcqmst09gv+1OZuKfUvPzA81hV9U1qDfoYPBMYh1O0CPm5O/iPpTsTvBaO8wrLiXQLdy6wx3J8MhOpa6hCPE5OmGGCsjLGUbzHHuEXiU02YDOHPDuW5ht9HPwEv20T7Qbqii926feWIb/CjUsVpe1S6au7BwfMIyDioewvUFwGb5fEs2zb59ykuxAdJVBt05t7dIOaNo+BhPHUCKPmXEpV1dvTiCdMYJtXAILKvxr9x952ZOKlX3F+xO8EUV1caXCl4lDB0BbPZKqWTbCPTzDMzsVsYZO1RmNbwhRmB44iruCMsQ4EjHRt8Hf5hvcGKy/c+hoZRMZ2l26fEs5fpOCmdpS91JgGzSLNswJXfTP/aAAwDAQACAAMAAAAQa/KIFbu3VuKD/UWFQ5+9GkhUNDZzI2y4nP8AiROsr8qpZ+Bx7IHTv56kpMuhlZvg4DKJubrv++mC+D/D9/6FouOC15+Aj/kjKqA+xJMmDvbIE4Mlh4XNugWcRpOWlDD+o+/DIZHETYbDhOtspE4QIbI1vcONw/fvf/P/AB318KML/8QAJBEBAQEAAgEEAgIDAAAAAAAAAQARITFBEFFhcYGhkbHB0fD/2gAIAQMBAT8QCyBDfPH7z9JHFOf99v7mAH5gBjrYbDRUPy/2xg1XIyXOeixPJAuS9jDAcAnSHLM6dg7lpi4R5tfFkW8SR2dhB9eESXUkG5tibdbVh6aWjEb7Sc1chtEDqHMDxh+ZZ2VXZZDJme6HkXXEtMkRoIn+7aHbYw/NyfiD4VoWjEyZ4uTPTJ9wIq8OPEoMmyM+V1BC0fy/4ZR3NrXZdwNzJxAHlH65uiGW5xhChZuldlzYDSzXhPRT4XGcb5xJW+f6gQccPv5nJkiFcD4uD3zDG5tu+pq4RX5mcHIJ/JkW0s4tAPa2LaAyHfJw8RDVYxmzruXHECRAjPQPNpvp/SBbX0PYyXZNszHYk7xeVh9BBGDLuKyHAPM+krhHpJg6kmbDxYRsNoe5Gh8knZ8QD8IcGQyN2rD6cPMSDiejxFNZOzfeXguHbK4OOrl3Zf/EACMRAQEBAQEAAgIBBQEAAAAAAAEAESExQVEQgXFhkaGx0fD/2gAIAQIBAT8Q2fLXztAnT3h/xvLB/wDfwTyz0ZheLHQr/b/RMsB/Dy2Dll57+Ayt5eQ93Zad625Tha8I4Iz3YsRrsDcPxnR/EAXRnsPm0PPTLOQZHtpq87DLL0snI+QuRt8hhk2YsCAGWoN23qJiz2HHbFf7+pyMW+l5y/oFbk3yjCbUvCfRED+Uq988yUAvmV82dNG36CL1Kt9PD/kg8STMCADs7XkwxdzX+eXfisQdVz+Nn0O+RpHNvuNXNMY2fYTBEsyo/fhEY+v92G+/4SCrG/3SD/qtJD4gs4YL1No4WhIZkMD5HFvFH+zsOZCkOt335ieETFsJxhEd6Z1OQfaXR9fId7GgfuRoa6esvzHX7mw9l3DxdjAizq6lpwnW+Bq1kB+JfMqkGvpz9QcfS29PZB8oLFeo2UQttuww4jhDh8G19anTerN5sjvUDgXEss3kkfxER7LGICdj8ZbweF3yH6kkMwcm2//EACYQAQACAgICAgIDAQEBAAAAAAEAESExQVFhcYGRobHB0fDh8RD/2gAIAQEAAT8QpiT5EIMvwjxafGMRkFolo3lqw8TYBa9irfbB/B1vg4hTUN1bGGcdcqlN93PuYdAGe2ucq+oEI4b0hQKAGjmX8IegHADVBmqV4iZOOBDgHSoD5gHkxOo3MRsc/iBwSvAJCki529hkPLjL1HtpdKp85H6ixtPFsgMCMVaqiA1dQRdCLXzOMz1jyoC6rGEO2EYdv8YE1/GOGV1xuDRqXjEdJSTcu2eA5lw3l/Mvj5ELW21smqjMSAyzjls/8S2LqDIOEPxQdFGEHcO1eLPiGQSEuqCPgom8rCt0Y6mF8Q0BNGAdy6E4ilM/hHUp4ZFX4L+IHhMVII55QMA3ACIhlWgolge5QguXxKuFEzDtLp42FxLMZl4JW6mPRVUwzM3+yVb4Aw2ISzrY4R+RxUCZHX7iTW8jY82q/MOT40hFsu2ADeAIBD4OpUKZ5ZQpnlhgGuTK8S9DdqNfqIeyjSceIsr+YEOJQuV7L7mx3g6IltWtksW5apcz5sgosJMizMSZVbS74JT1EFnmUzHC1Q8QxG/22bNasHhfA1XzKFjb+sP8hMGcF/EbYWLjwM4nQY+1YE2gXdYi7QuUdxc/vQC67StShKBZZ8AGnw5lTQ6Qr7hgHoDyfMLhjfiwB8fiXels/wBkFG4B6fcyc1LHmAZLxL4FWm0zBgK7XFt82JqLBxM5cUQV6lhhLXcWvcRpCS3kInz8pg1b5gR76eCL9wf1jWsijqyOONBIurC6lUUYllYgVmOW6KTApZhYaq7iklXhe8BgeoqpG05YNiP1E0QWhmwX6TKgWU9NS0rughDzBAzXEuTHobi5xBucLXmLdHZiWo6mTpyO/wDiO/dxtilqFT9bfp1KqUFPqotmlHF3BTo2I6o7VCPnxOORFEtZrmIJV1ijMr6DaoXttavq5XsYNiERgw2Ok49RRxj6lKVr5iogbHQvEJTabb3mvi6lJZxRz5jJDMsnuFKXBStzMVdRIUdkD4hEtqj5izFcW5LWTIu9g+CjoKjCz32Tpk+GwRten8pEUJhwJO+02gLtE00rfiF1nBBTTTC+dw+AJUs5PiVUumu4Bxb2y3wqFLP5lYBZq11AQ07uEpBwo8xOAN06mMuEIW+YEMGolbuZR3UbmArYcMdLCykw2zKncq5Y6IYMraQeRHMO+acH2QydEZOBeBKvC1fr3ABaF4YIjsUpuyWHIlDK8j9Y+Jdz5APvFPNGIKIC9QSrrLqjbcQoM2wbhGmJW9YL8nCsKwb1bKG5/KF28eSGkWOfEOKQeoshEaMkNHcq0lmPIDHsIhLNU8UR/gjshYPGIEIod7XE3YkcdrH2lvmL2GUDAAzZn+HtiTtO4K2jtFbQUI3f/P8AcaCWVl6ecxeTHekxw0VnWMdzNujU3C8moPODR1ACc+p3gbhm84YzA1RX3Arco7Ut8QxSROClCrzFPEtzBqqsamFrMXucbRLkH2MCwBl8QWrcT0zxY+soLV/UMZ02m14jiYwTkLBpO4QgL4zN0jrSDHacgHaGbguwjZqHQG3D3cZEQlhK4z1B3R6j1BIkHXHqahd5Ul/UINrLNcHcvtU/2x37FRauBHdCRXl4sgQOHgDGAmodRY6rEYJ0gjnEXsYyYECpvYh99xhbYxYu42JmyouM2vmoWIahBWjO03WGpwzF3bfgP/JAOOnUFkvgAYwr5KM/1iLakn5/AmchzeUtfBpL8WzlEtWXkvjxEhBYqHPIMI/fzLSHrh9rqYGgt4HgiM8JRt8Suh+scw9rCmF4DMDE3iOccQNG8yumpXldJeOHBGdqjiYFMJwJTWRQaYaoYnAn+h9Tdjway6MGZl50RuMK4rSeYp1m4HxA3+milStobQ3ShGC/JGimtS0CJ5V27Zbmrl6/wxWHLgLlNG6LxjjMwNKdg2z1iIBoZsRcEeRfkuEv8gtmRvhBMWxfv4h9kJqgC8rd8ZiVBp8wGaF7hj8YqLc3b3GdDFzKsUSyPuze0DizAo3FBcqVWCAGDdsOJ9xrc2uriuzsMeFlAsJaXRLgfTWu04DlepbylqMlasBPKXqLNPYNpd4FtxpJxRbqfw/MUK96cwGlG+HPJ9ES2wIY6p8xMLE6Bo0C1b1gZV8dsZq2qA81EgqcCuIBxXcQAxY1aPMGqh9qVhRdu4HCYUwabm2AiDPMUkKo/wDtKo6hHEZUN3XHnAmexf6ECl5XmCNleoopK8ac00w1ZF/rxc1e2VbqgYQFiHFr/FROY40sSXOnNTIkx4GUt1UCoXzxDlfieLl6XRobtn+4hV1rSrtbXiBQkNOYeFkagrYVqX03IChIoEHqAXX6ieKErSfco1YOItuUPI+kMgqWvRckdP7xj4wP9fUsCnSYdrwQMbDJ79I0qlw9Xq7RTR34CVX4S9kzmHP5hRSRus4fiUjXEAsVRCMs6mgR3M3gf0Q6yFhboqU8seaFquWj9QPUyoftCFOOgaPbxCc9v+iAsYB+CFHlDI1DqLFsypSlZiFgogALKQZgjQgRwGRAbCKnxM5lq43pLu6GrGo8qoXZ247BnhUQi0XWI+zRXdZBjeBycC6DuUzR4ULegfER51SuqIthyKyMZbqKls+ZeE1mjgLv6JcJapeT5LLCwVJe1+eJyShRy9sbebhqGC4bDWZcoITaxpgBU+IBPnqDIYherfUxSPniJdqNQYJaukjdMpxC828HmXaqVZRawI4S8O4l/s03oD+iYC+NoonqJ+3JJ58Hlx5hpwI5IRMCC4trcugvUt3LB3i88VAEVQ2GzX9pCmBWosi6tA7tjIxfEkG2JkMO/MMNB62w5uLlcwqLItl3cC02QFq4xq5iMyy+ZhjHsnydSnLhJQcXvuOQ0ZO4rcsnG7v9Tha6OxTWonW35N1CiTs5Xag7998wjHAj07Oas+IxQU84Cv4uJZJkFziMWIlmcRwHqKleHqOxUYRrO/4mmkzVKfyizRJmvWYy9flqLQq1k7zCoAmV6mPfLkrRBDM+UECpc4IOBoJdlBgyHKTIoQSMmbYUT8MJlyPEOVEWimTCe4kTULU94xLoKHi41MfFNOPwB+YNbQEjZWY3mj+ez8xdVfC2NK9CP3Arr1bo9y1opl6R4Pn8xgSLqlZrPJeiA2Wsh7SjqHCdf26gO86HvuA1sJr5lmNxh0L/APngzItywRfEAUColCpCOqNOajqzHUsvWYVKcAoNY7wXAFu4jt0YD0jGG/TkaEOQcnO4jmyQrOwNp6lJNW2kKFHWwYuxaFrJ/m4VihMAoZU9Awt5iKY0K+pXvzLd0j218BAVopyajHWNXmZUWQWWA1Lrc3b1agCCRSlLLAq3BhVytCCnJ1mMBVxmBahUsbw9RmsRJYBYY1ChZHmA4XBI27INLo8sZXNwnUCugg1k6JZSw6oN+TuO+sx5D6qC2MkeQWfuUq87Hl484hNAcGlo2HtF+COl3a2+pfAcKbSllbeURGlFz7PpstkvliKBF7JC6K+IUxUQ0oLGNRguhE8sO4hQm2uZbtIiAKtBVZC4V8Mq36U2e4CChXKVG0sUQtvgW5cIya2103Fq0K1Q0NHBQ/zDKAXOGy39w0o42HJMlsHarB5iwrxVWsr/ALqKUZunUNybrKw08LC45i2YMDVLBqVdwC1YD9zUKy8aQgpKcNzEqxjzRLlECOAKy57ueUhBE7D9TM08xdM3CxGSLjsra3ejDi7juDaFshVP4ZiK4E0Mtem3oJbJWjlJ39H3B0lCcNgguAAAswtXYv0Q9aK29RbAC0rK+4lEHcqkxzSAvtxEcBHKninY9sQ8wI1PhR1bXUApqEjXwjHYA0xFGXzFazca5bdygdomYg56TAOXuBWee1Q/ymFPArRfh/rqKkrpd2P6WEtLRHIucxISwrWDBCKgAr3GTViwTQ0fxKVspgEtNxSs7vHMbTui/bKK5uSk+o5zmWCDFQB+YeBa6ly9sWIKVfYlr8KLzR/2AlY2NxUpl+EwjUfv/wAglbfeKYaCK1sGMDgVp6glzurLml0q8xCQ8YFPJCtNjYrPqN29pkYSceqIoZvySvpcKQHpvxGwnsOssbMR8EVK4gjKoqZxc//Z" alt="Foto de Irenildo Raimundo de Sales Pereira Junior">'
        + '<div class="quem-name">Irenildo Raimundo de Sales Pereira Junior</div>'
        + '<div class="quem-desc">Criador do Your DC — desenvolvedor de apps, análise de dados e marketing digital.</div>'
        + '<a class="quem-link" href="https://www.linkedin.com/in/irenildojunior" target="_blank" rel="noopener noreferrer">Ver perfil no LinkedIn <span aria-hidden="true">›</span></a>'
        + '</div>';
      openSheet(html);
    }

    /* ================= Páginas legais ================= */
    /* E-mail oficial de contato do app (contato@yourdc.com.br):
       é ele que aparece no Contate-nos, na seção Contato das
       Configurações e no fim das páginas legais — e é para ele que
       o formulário de Sugestões e Reclamações abre o e-mail. */
    var LEGAL_CONTACT = "contato@yourdc.com.br";
    /* 1.3.7: lendo Termos/Privacidade a partir do cadastro, Voltar,
       Fechar e o botão do fim retornam ao formulário preenchido. */
    function bindLegalBack(onBack){
      if(!onBack) return;
      var backBtn = document.getElementById("legalBack");
      if(backBtn) backBtn.addEventListener("click", onBack);
      Array.prototype.forEach.call(sheetEl.querySelectorAll(".set-back, .gear"), function(b){
        b.removeAttribute("onclick");
        b.addEventListener("click", onBack);
      });
    }
    function openPrivacidade(onBack){
      var html = sheetHead("Política de Privacidade") + '<div class="legal">'
        + '<p class="upd">Última atualização: dezembro de 2026</p>'
        + '<p>Esta política explica, de forma simples, quais dados o Your DC guarda, onde eles ficam e quais são os seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD — Lei nº 13.709/2018).</p>'
        + '<h4>1. Quais dados o app guarda</h4>'
        + '<p>Somente os dados que você mesmo digita no app:</p>'
        + '<ul>'
        + '<li>Seus lançamentos financeiros: receitas, despesas, valores, datas, categorias e contas (conta corrente, dinheiro e caixinha);</li>'
        + '<li>Contas a pagar e valores a receber, com vencimentos;</li>'
        + '<li>Investimentos e bens que você cadastra na aba de ativos;</li>'
        + '<li>Dados dos clientes que você cadastra: nome e, apenas se você preencher, CPF, data de nascimento, endereço e telefone;</li>'
        + '<li>Suas configurações: nome e tema do app.</li>'
        + '</ul>'
        + '<h4>2. Onde os dados ficam</h4>'
        + '<p>Por padrão, todos os dados ficam guardados <b>somente no seu aparelho</b>, no armazenamento local do navegador ou do programa. Se você criar uma conta e entrar no app, uma cópia dos seus dados também fica guardada em um <b>backup na nuvem</b>, vinculada ao seu e-mail, para que você possa recuperar tudo ao trocar de aparelho. Esse backup sobe <b>criptografado</b>: os dados são embaralhados no seu aparelho, com uma chave só sua, antes de sair dele — nem quem acessar o banco de dados da nuvem consegue ler o conteúdo. Quem não cria conta continua usando o app só no aparelho, e nada é enviado para a internet.</p>'
        + '<h4>3. Compartilhamento com terceiros</h4>'
        + '<p>Seus dados <b>não são vendidos</b>. Para funcionar, o app usa serviços de infraestrutura: Supabase (conta e backup criptografado), Google (somente se você entrar com o Google) e a rede de entrega do programa do Supabase. O app não exibe anúncios, não usa rastreadores e não coleta estatísticas de uso.</p>'
        + '<h4>4. Seus direitos (LGPD)</h4>'
        + '<p>Como os dados ficam no seu aparelho, você tem controle total sobre eles: pode ver, corrigir e apagar qualquer informação a qualquer momento, direto no app, sem precisar pedir autorização a ninguém. Você também pode pedir informações sobre o tratamento dos seus dados pelo contato no fim desta página.</p>'
        + '<h4>5. Como apagar os dados</h4>'
        + '<p>Para apagar tudo de uma vez: abra as <b>Configurações</b> (ícone de engrenagem no topo), na seção <b>Conta e backup</b>, toque em <b>“Apagar todos os dados”</b> e confirme. O app apaga os dados deste aparelho <b>e o backup na nuvem</b> — depois de apagados não há como recuperá-los, nem ao abrir o app de novo. Você também pode limpar os dados do site nas configurações do seu navegador.</p>'
        + '<h4>6. Segurança</h4>'
        + '<p>Seus dados ficam protegidos pelo bloqueio do seu próprio aparelho e, na nuvem, pela criptografia feita no próprio aparelho antes do envio: a chave que abre o backup fica com você e é protegida pela senha da sua conta. Recomendamos usar senha, PIN ou biometria no celular ou computador. Se você perder o aparelho sem ter uma cópia dos dados, eles não poderão ser recuperados.</p>'
        + '<h4>7. Contato</h4>'
        + '<p>Dúvidas sobre privacidade e seus dados: <a href="mailto:'+LEGAL_CONTACT+'">'+LEGAL_CONTACT+'</a></p>'
        + '</div>'
        + (onBack ? '<div class="btnrow"><button class="btn org block" id="legalBack">Voltar ao cadastro</button></div>' : "");
      openSheet(html, true);
      bindLegalBack(onBack);
    }
    function openTermos(onBack){
      var html = sheetHead("Termos de Uso") + '<div class="legal">'
        + '<p class="upd">Última atualização: dezembro de 2026</p>'
        + '<h4>1. O que é o Your DC</h4>'
        + '<p>O Your DC é uma ferramenta pessoal de organização financeira: ele ajuda você a registrar receitas, despesas, contas a pagar, valores a receber e investimentos. Ao usar o app, você concorda com estes termos.</p>'
        + '<h4>2. O app não movimenta dinheiro</h4>'
        + '<p>O Your DC é apenas uma ferramenta de registro e organização. Ele não é um banco nem uma instituição financeira, não movimenta dinheiro de verdade, não faz pagamentos e não substitui a orientação de um profissional de finanças.</p>'
        + '<h4>3. Sua responsabilidade</h4>'
        + '<p>Você é responsável pelos dados que lança no app e pelo uso que faz dele. Confira sempre os valores: cálculos, projeções, juros e saldos exibidos são estimativas feitas a partir dos dados que você informou e das configurações que você definiu.</p>'
        + '<h4>4. Seus dados</h4>'
        + '<p>Os dados ficam guardados no seu aparelho e, se você criar uma conta, em backup criptografado na nuvem, como explicado na Política de Privacidade. Fazer cópias de segurança e proteger o aparelho é responsabilidade sua.</p>'
        + '<h4>5. Propriedade</h4>'
        + '<p>© 2026 Your DC — Todos os direitos reservados. O app, o nome Your DC e o seu visual pertencem ao seu criador. Não é permitido copiar, revender ou redistribuir o app sem autorização.</p>'
        + '<h4>6. Alterações</h4>'
        + '<p>Estes termos podem ser atualizados em novas versões do app. A versão vigente é sempre a exibida dentro do próprio app.</p>'
        + '<h4>7. Contato</h4>'
        + '<p>Dúvidas sobre estes termos: <a href="mailto:'+LEGAL_CONTACT+'">'+LEGAL_CONTACT+'</a></p>'
        + '</div>'
        + (onBack ? '<div class="btnrow"><button class="btn org block" id="legalBack">Voltar ao cadastro</button></div>' : "");
      openSheet(html, true);
      bindLegalBack(onBack);
    }


    /* ================= Administração (0.99.3, padrão Gabarita) =================
       Painel só para o administrador mestre (conta Google do dono) e
       administradores que ele adicionar depois. A lista de contas, as
       administradores vivem no Supabase atrás de
       funções que conferem o administrador no servidor (list_users,
       list_admins, grant_admin, revoke_admin) — quem não é administrador não recebe dado nenhum,
       mesmo chamando a função na mão. Sem o SQL aplicado no projeto, o
       painel mostra "ativação pendente" e nada quebra. */
    var MASTER_ADMIN_EMAIL = "bigjuniorgato@gmail.com";
    var adminKnown = null;      // null=não conferido, true/false
    function myEmail(){ return cloudUser && cloudUser.email ? String(cloudUser.email).toLowerCase() : ""; }
    function isMasterAdmin(){ return myEmail() === MASTER_ADMIN_EMAIL; }
    function sbRpc(name, args){
      if(!ensureSb() || !sb || !cloudUser) return Promise.resolve({error:{message:"sem sessão"}});
      try{ return Promise.resolve(sb.rpc(name, args || {})); }
      catch(e){ return Promise.resolve({error:{message:String(e && e.message || e)}}); }
    }
    function refreshAdminKnown(){
      if(isMasterAdmin()){ adminKnown = true; return Promise.resolve(true); }
      if(!cloudUser){ adminKnown = false; return Promise.resolve(false); }
      return sbRpc("list_admins").then(function(res){
        adminKnown = !!(res && !res.error && Array.isArray(res.data));
        return adminKnown;
      }).catch(function(){ adminKnown = false; return false; });
    }
    var adminState = {tab:"cadastros", users:null, admins:null, err:"", q:"", sel:null, loading:false, loadSeq:0};
    /* 1.2.5: cadastros sempre frescos — recarrega ao abrir a
       Administração/aba Cadastros e a cada 30s com a tela aberta,
       sem depender de fechar/abrir o app. */
    function adminLoad(){
      var seq = ++adminState.loadSeq;
      adminState.loading = true;
      return Promise.all([
        sbRpc("list_users"), sbRpc("list_admins")
      ]).then(function(rs){
        if(seq !== adminState.loadSeq) return;
        adminState.loading = false;
        var okU = rs[0] && !rs[0].error && Array.isArray(rs[0].data);
        var okA = rs[1] && !rs[1].error && Array.isArray(rs[1].data);
        if(okU) adminState.users = rs[0].data;
        if(okA) adminState.admins = rs[1].data;
        adminState.err = (okU || okA) ? "" : (adminState.users || adminState.admins ? "falha" : "pendente");
      }).catch(function(){
        if(seq !== adminState.loadSeq) return;
        adminState.loading = false;
        adminState.err = (adminState.users || adminState.admins) ? "falha" : "pendente";
      });
    }
    var adminTimer = null;
    function adminRenderCard(){
      var card = document.getElementById("adminCard");
      if(!card) return;
      var ae = document.activeElement;
      if(ae && (ae.id === "admSearch" || ae.id === "admNewEmail")) return;
      card.innerHTML = adminHTML();
      bindAdmin();
    }
    function adminRefresh(){
      if(!(isMasterAdmin() || adminKnown === true)) return;
      if(!adminTimer){
        adminTimer = setInterval(function(){
          if(!document.getElementById("adminCard")){
            clearInterval(adminTimer); adminTimer = null; return;
          }
          if(!adminState.loading) adminLoad().then(adminRenderCard);
        }, 30000);
      }
      adminLoad().then(adminRenderCard);
      adminRenderCard();
    }
    function adminFmtDateTime(v){
      if(!v) return "";
      var d = new Date(v);
      if(isNaN(d.getTime())) return "";
      try{
        var p = {};
        new Intl.DateTimeFormat("pt-BR", {timeZone:"America/Sao_Paulo", day:"2-digit", month:"2-digit", year:"numeric", hour:"2-digit", minute:"2-digit", hour12:false})
          .formatToParts(d).forEach(function(x){ p[x.type] = x.value; });
        return p.day+"/"+p.month+"/"+p.year+" "+p.hour+":"+p.minute;
      }catch(e){ return String(v).slice(0,16).replace("T"," "); }
    }
    function adminIsAdmin(email){
      if(String(email||"").toLowerCase() === MASTER_ADMIN_EMAIL) return true;
      return (adminState.admins || []).some(function(a){
        return String(a.email||a||"").toLowerCase() === String(email||"").toLowerCase();
      });
    }
    function adminHTML(){
      var tabs = [["administradores","Administradores"],["cadastros","Cadastros"]];
      var h = '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:2px 0 12px">'
        + tabs.map(function(t){
            var on = adminState.tab === t[0];
            return '<button type="button" class="btn '+(on?"org":"ghost")+' sm" data-admtab="'+t[0]+'" style="min-height:44px">'+t[1]+'</button>';
          }).join("")
        + (adminState.loading ? '<span style="align-self:center;color:var(--mut);font-size:12px;font-weight:700">Atualizando…</span>'
           : adminState.err === "falha" ? '<span style="align-self:center;color:var(--mut);font-size:12px;font-weight:700">Não atualizou</span>' : "")
        + "</div>";
      if(adminState.err === "pendente"){
        return h + '<div class="kv"><span class="k">Administração</span><span class="v">Ativação pendente no Supabase</span></div>';
      }
      if(adminState.users === null && adminState.admins === null){
        return h + '<div class="kv"><span class="k">Carregando…</span><span class="v"></span></div>';
      }
      if(adminState.tab === "administradores"){
        var list = adminState.admins || [{email:MASTER_ADMIN_EMAIL}];
        h += list.map(function(a){
          var em = String(a.email || a || "");
          var master = em.toLowerCase() === MASTER_ADMIN_EMAIL;
          return '<div class="kv"><span class="k">'+esc(em)+(master?' · mestre':"")+'</span><span class="v">'
            + (master || !isMasterAdmin() ? "" : '<button type="button" class="btn red-ghost sm" data-revokeadmin="'+esc(em)+'">Remover</button>')
            + "</span></div>";
        }).join("");
        if(isMasterAdmin()){
          h += '<div class="field" style="margin-top:12px"><label>E-mail do novo administrador</label>'
            + '<input id="admNewEmail" type="email" placeholder="e-mail" autocomplete="off"></div>'
            + '<div class="btnrow"><button type="button" class="btn org block" id="admAddAdmin">Adicionar administrador</button></div>';
        }
        return h;
      }
      /* Cadastros */
      var users = adminState.users || [];
      var q = adminState.q.toLowerCase();
      var shown = users.filter(function(u){
        return !q || String(u.email||"").toLowerCase().indexOf(q) >= 0 || String(u.name||"").toLowerCase().indexOf(q) >= 0;
      });
      h += '<div class="field"><label>Buscar</label><input id="admSearch" type="search" placeholder="Nome ou e-mail" value="'+esc(adminState.q)+'"></div>'
        + '<div class="kv"><span class="k">'+users.length+' cadastros</span><span class="v"></span></div>';
      if(adminState.sel){
        var u = null;
        users.forEach(function(x){ if(String(x.email||"").toLowerCase() === adminState.sel) u = x; });
        if(u){
          h += '<div style="margin-top:10px"><div class="kv"><span class="k"><b>'+esc(u.name || u.email || "")+'</b></span><span class="v">'+(adminIsAdmin(u.email)?'Administrador':'')+'</span></div>'
            + '<div class="kv"><span class="k">'+esc(u.email||"")+'</span><span class="v"></span></div>'
            + (u.created_at ? '<div class="kv"><span class="k">Cadastro</span><span class="v">'+esc(adminFmtDateTime(u.created_at))+'</span></div>' : "")
            + (u.last_sign_in_at ? '<div class="kv"><span class="k">Último acesso</span><span class="v">'+esc(adminFmtDateTime(u.last_sign_in_at))+'</span></div>' : "")
            + (isMasterAdmin() && !adminIsAdmin(u.email)
                ? '<div class="btnrow"><button type="button" class="btn ghost block" id="admGrantAdmin">Transformar em administrador</button></div>' : "")
            + "</div>";
          return h;
        }
        adminState.sel = null;
      }
      h += shown.map(function(u){
        return '<button type="button" class="menu-item" data-admuser="'+esc(String(u.email||"").toLowerCase())+'" style="width:100%;text-align:left">'
          + '<span style="flex:1;min-width:0"><span style="display:block;overflow:hidden;text-overflow:ellipsis">'+esc(u.name ? (u.name+" · "+(u.email||"")) : (u.email||""))+'</span>'
          + (u.created_at ? '<span style="display:block;color:var(--mut);font-size:12px;font-weight:600">'+esc(adminFmtDateTime(u.created_at))+'</span>' : "") + "</span>"
          + (adminIsAdmin(u.email) ? '<span style="color:var(--mut);font-size:12px;font-weight:700">Administrador</span>' : '') + "</button>";
      }).join("");
      return h;
    }
    function bindAdmin(){
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-admtab]"), function(b){
        b.addEventListener("click", function(){ adminState.tab = b.getAttribute("data-admtab"); adminState.sel = null; openSettings("admin"); adminRefresh(); });
      });
      var search = document.getElementById("admSearch");
      if(search) search.addEventListener("input", function(){
        adminState.q = search.value;
        var pos = search.selectionStart;
        openSettings("admin");
        var again = document.getElementById("admSearch");
        if(again){ again.focus(); try{ again.setSelectionRange(pos,pos); }catch(e){} }
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-admuser]"), function(b){
        b.addEventListener("click", function(){ adminState.sel = b.getAttribute("data-admuser"); openSettings("admin"); });
      });
      function done(msg){ toast(msg); adminRefresh(); }
      var add = document.getElementById("admAddAdmin");
      if(add) add.addEventListener("click", function(){
        var em = String((document.getElementById("admNewEmail")||{}).value || "").trim().toLowerCase();
        if(!em || em.indexOf("@") < 0){ toast("Digite o e-mail do administrador."); return; }
        sbRpc("grant_admin", {p_email: em}).then(function(res){
          if(res && res.error){ toast("Não foi possível adicionar o administrador."); return; }
          done("Administrador adicionado.");
        });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-revokeadmin]"), function(b){
        b.addEventListener("click", function(){
          sbRpc("revoke_admin", {p_email: b.getAttribute("data-revokeadmin")}).then(function(res){
            if(res && res.error){ toast("Não foi possível remover o administrador."); return; }
            done("Administrador removido.");
          });
        });
      });
      var grant = document.getElementById("admGrantAdmin");
      if(grant) grant.addEventListener("click", function(){
        sbRpc("grant_admin", {p_email: adminState.sel}).then(function(res){
          if(res && res.error){ toast("Não foi possível transformar em administrador."); return; }
          done("Administrador adicionado.");
        });
      });
    }

    /* ================= Configurações =================
       Sistema de navegação do Gabarita: a tela inicial das
       Configurações é uma LISTA de itens e cada item abre a sua
       própria tela cheia, com botão Voltar para a lista — nada de
       abas no topo. As páginas são: "Conta e backup" (o único lugar
       do login em todo o app: entrar/criar conta, Trocar de conta e
       Sair da conta moram só aqui), "Bloqueio por PIN" (o cadeado
       deste aparelho, separado do login), "Aparência" (tema +
       ocultar valores), "Perfil" — só o nome da pessoa. A renda fixa é um lançamento
       recorrente no Lançar saldo (menu +), fora das Configurações —,
       "Categorias", o único lugar onde se gerencia categorias,
       subcategorias, ícones e as opções das origens, e "Geral"
       (Contas, Contato, Privacidade e termos e Quem somos). Cada página monta só o seu conteúdo; o Salvar de cada
       página grava só os campos presentes nela (saveSettingsFields),
       sem tocar no que mora nas outras páginas. */
    /* Salva os campos de configuração PRESENTES na tela agora: cada
       campo só é lido (e gravado) se o seu input existir no DOM —
       o que não está na página continua exatamente como estava
       guardado. Nenhum campo de saldo entra aqui: saldo só muda
       por lançamento. Os valores antigos de renda extra
       (extraIncomeAmount/extraIncomeDay) nunca são tocados: o campo
       saiu da tela, mas o dado guardado continua o mesmo. */
    function saveSettingsFields(){
      var st = S.settings;
      function has(id){ return !!document.getElementById(id); }
      if(has("sName")) st.userName = fieldVal("sName").trim().slice(0,120);
      if(has("sBank")) st.bankName = fieldVal("sBank");
      /* Caixinha sem configuração nesta tela (17/12/2026): taxa/IR
         guardados não são lidos nem alterados aqui. */
      if(has("sHide")) st.hideValues = !!document.getElementById("sHide").checked;
      save();
    }
    function openSettings(tab){
      var st = S.settings;
      var b = balances();
      function sec(title, inner){
        return '<div class="set-sec"><div class="set-sec-h">'+title+'</div><div class="set-card">'+inner+"</div></div>";
      }
      /* 1 — Conta e backup (página própria): o único lugar do login
         em todo o app e dos DOIS botões de apagar (0.84: "Apagar todos
         os dados" veio do Geral para cá; "Excluir conta" já estava).
         Com conta ativa, o Trocar de conta (swapAccountFlow) fica no
         topo, no canto superior: sair e entrar com outra conta no
         mesmo aparelho, sem apagar o backup de quem saiu. */
      var contaInner = "";
      if(cloudUser && !guestMode){
        var contaNome = accountDisplayName(cloudUser) || String(st.userName || "").trim();
        contaInner = (contaNome ? '<div class="kv"><span class="k">'+esc(contaNome)+'</span><span class="v"></span></div>' : "")
          + '<div class="kv"><span class="k">'+esc(cloudUser.email || "")+'</span><span class="v" style="color:var(--grn)">Backup ativo</span></div>'
          /* 0.97 (V11): sair apagando os dados deste aparelho — a
             próxima pessoa no aparelho não vê nada de quem saiu. O
             backup na nuvem não é apagado. */
          + (isGoogleAccountUser() ? '<div class="btnrow"><button class="btn ghost block" id="sNewPw">Criar nova senha</button></div>' : '')
          + '<div class="btnrow"><button class="btn red-ghost block" id="sOutWipe">Sair</button></div>'
          /* Excluir conta (0.82; botão vermelho e pequeno desde a 0.84):
             separada do "Apagar todos os dados" (que só limpa os dados
             e mantém a conta). Botão discreto, menorzinho — nada grande
             nem em destaque. */
;
      } else if(cloudConfigPresent()){
        contaInner = '<div class="kv"><span class="k">Backup em nuvem</span><span class="v">Desligado</span></div>'
          + '<div class="btnrow"><button class="btn org block" id="sLogin">Entrar / Criar conta</button></div>';
      } else {
        contaInner = '<div class="kv"><span class="k">Backup em nuvem</span><span class="v">Em ativação</span></div>'
          + '<div class="btnrow"><button class="btn ghost block" id="sLogin">Entrar / Criar conta</button></div>';
      }
      /* 1b — Bloqueio por PIN (página própria, junto da conta): o
         cadeado deste aparelho, separado do login (que é do backup).
         Criar é imediato; Alterar e Desativar pedem o PIN atual
         correto antes (nos fluxos changePinFlow / disablePinFlow);
         "Bloquear agora" pede confirmação antes de bloquear
         (confirmLock), igual ao botão do menu do +. */
      var pinInner = "";
      if(pinEnabled()){
        pinInner = '<div class="kv"><span class="k">Bloqueio por PIN</span><span class="v" style="color:var(--grn)">Ativado</span></div>'
          + '<div class="btnrow"><button class="btn ghost" id="sPinChange" style="flex:1">Alterar PIN</button><button class="btn red-ghost" id="sPinOff" style="flex:1">Desativar PIN</button></div>'
          + '<div class="btnrow"><button class="btn org block" id="sPinLockNow">Bloquear agora</button></div>';
      } else {
        pinInner = '<div class="kv"><span class="k">Bloqueio por PIN</span><span class="v">Desativado</span></div>'
          + '<div class="btnrow"><button class="btn org block" id="sPinCreate">Criar PIN</button></div>';
      }
      /* 2 — Perfil: só o nome fica aqui. Não há renda nas
         Configurações: o salário (e qualquer renda fixa) é um
         lançamento recorrente no Lançar saldo (menu +), categoria
         Salário, recorrência mensal. A caixinha não tem configuração
         nas Configurações. NÃO há campo de "renda
         extra mensal": renda extra não é recorrente — os valores
         antigos de extraIncomeAmount/extraIncomeDay ficam guardados
         intocados. */
      var perfilInner = '<div class="field"><label>Seu nome</label><input id="sName" type="text" value="'+esc(st.userName)+'" placeholder="Nome" maxlength="120"></div>';
      /* 3 — Contas: mostra os saldos e o BANCO da conta corrente.
         Saldo NÃO se edita aqui — ele só muda por lançamento (entrada,
         saída, depósito ou transferência). O que se edita é só o banco:
         escolhendo um, o nome da conta corrente passa a mostrar o
         banco ("Banco Inter - Conta Corrente") em todo o app. */
      var contasInner = '<div class="field"><label>Banco da conta corrente</label><select id="sBank">'
        + '<option value="">Conta Corrente (sem banco)</option>'
        + BANKS.map(function(bk){ return '<option value="'+esc(bk)+'"'+(bankName()===bk? " selected":"")+">"+esc(bk)+"</option>"; }).join("")
        + "</select></div>"
        + ACCOUNTS.map(function(a){
          return '<div class="kv"><span class="k">'+oi(accIcon(a.id))+accName(a.id)+'</span><span class="v">'+fmtPlain(b[a.id])+"</span></div>";
        }).join("");
      /* 4 — Caixinha: SEM configuração nas Configurações (decisão
         do dono, 17/12/2026). A caixinha/reserva, o saldo, as metas
         e os dados guardados continuam intactos; adicionar dinheiro
         é pelo + (Lançar saldo / Depositar na caixinha). */
      /* 5 — Aparência: exatamente como já era (tema + ocultar valores). */
      var curId = themeId(); var curTh = THEMES[curId];
      var aparenciaInner = '<div class="field"><label>Tema do app</label><div class="theme-picker">'
        + '<button type="button" class="theme-field" id="themeField" aria-haspopup="listbox" aria-expanded="false">'
        + '<span class="theme-field-nm" id="themeFieldNm">'+curTh.name+'</span>'
        + '<span class="theme-chev" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg></span>'
        + '</button>'
        + '<div class="theme-list" id="themeList" role="listbox" aria-label="Temas">'
        + THEME_ORDER.map(function(id){
            var th = THEMES[id]; var on = curId===id;
            return '<button type="button" class="theme-row" role="option" aria-selected="'+(on?"true":"false")+'" data-theme="'+id+'">'
              + '<span class="theme-nm">'+th.name+'</span>'
              + '<span class="theme-check" data-check="'+id+'">'+(on?"✓":"")+'</span></button>';
          }).join("") + "</div></div></div>"
        + '<div class="switch-row"><span>Ocultar valores</span><span class="switch"><input type="checkbox" id="sHide"'+(st.hideValues?" checked":"")+'><span class="tr"></span></span></div>';
      /* 6 — Contato: fica aqui, na página Geral — é onde a pessoa
         procura ajuda (nos grandes apps, a ajuda também mora nas
         configurações/perfil). Uma entrada só: "Contate-nos" abre a
         tela de ajuda, onde moram JUNTOS as perguntas frequentes, o
         formulário de Sugestões e Reclamações, as mensagens já
         enviadas e o e-mail oficial do app (contato@yourdc.com.br) —
         sem botão de e-mail separado aqui, porque o e-mail já está
         dentro do Contate-nos. */
      var contatoInner = '<button class="menu-item" id="sContato"><span class="ic">💬</span>Contate-nos<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
      /* 7 — Privacidade e termos. */
      var legalInner = '<button class="menu-item" id="sPriv">Política de Privacidade<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>'
        + '<button class="menu-item" id="sTermos">Termos de Uso<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
      /* Apagar dados (0.84: mudou do Geral para Conta e backup, junto
         com o "Excluir conta"): botão vermelho e pequeno, discreto (nada
         grande nem em destaque). Apaga os dados deste aparelho E o backup
         na nuvem, de verdade — as tarefas do MY CD não são apagadas. */
      var apagarInner = '<div class="btnrow"><button class="btn red-ghost sm" id="sWipe">Apagar todos os dados</button>'
        + ((cloudUser && !guestMode) ? '<button class="btn red-ghost sm" id="sDeleteAccount">Excluir conta</button>' : '') + '</div>'
        + '<p style="font-size:13px;color:var(--mut);margin:8px 0 0">Apaga deste aparelho e do backup na nuvem.</p>';
      /* 9 — Quem somos: um item discreto no fim da página Geral, no mesmo
         padrão dos itens de Privacidade/Termos. Ao clicar, abre a
         folha do criador (foto, nome e link do LinkedIn) — nenhum
         dado do app muda. */
      var quemInner = '<button class="menu-item" id="sQuem">Quem somos<span style="margin-left:auto;color:var(--mut);font-weight:400">›</span></button>';
      /* Navegação (sistema do Gabarita): sem argumento, abre a LISTA
         de itens das Configurações; com o nome de uma página, abre
         direto aquela tela cheia — é o caminho de volta dos fluxos
         que moram numa página (PIN volta para "pin", sair/trocar de
         conta para "conta", editores de categoria para "categorias").
         Cada página monta só o próprio conteúdo e liga só os próprios
         controles: as ligações abaixo são todas protegidas pela
         existência do elemento, então rodam sem efeito nas páginas
         onde o elemento não mora. */
      /* A engrenagem chama openSettings direto pelo addEventListener,
         então "tab" pode vir como o evento de clique: só vale como
         página quando é texto; qualquer outra coisa abre a lista. */
      var page = (typeof tab === "string" && tab) ? tab : "home";
      if(page === "seguranca") page = "conta"; // nome da época das abas
      var SET_ICONS = {
        conta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
        pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
        aparencia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a10 10 0 0 1 0 20z" fill="currentColor" stroke="none"/></svg>',
        perfil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
        categorias: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
        admin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
        baixar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
        geral: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/></svg>'
      };
      function setItem(key, title, sub){
        return '<button type="button" class="set-item" data-setpage="'+key+'">'
          + '<span class="set-ic">'+SET_ICONS[key]+"</span>"
          + '<span class="tt"><b>'+title+"</b>"+(sub? "<span>"+esc(sub)+"</span>" : "")+"</span>"
          + '<span class="chev" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6"/></svg></span></button>';
      }
      function setPageHead(title){
        return '<div class="set-phead"><button type="button" class="set-back" id="setBack"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>Voltar</button>'
          + '<button class="gear" style="width:40px;height:40px" onclick="closeSheet()" aria-label="Fechar">✕</button></div>'
          + '<div class="set-ptitle">'+esc(title)+"</div>";
      }
      var saveFoot = '<div class="foot"><button class="btn org" id="sSave">Salvar</button></div>';
      if(page === "home"){
        openSheet(sheetHead("Configurações")
          + '<div class="set-list">'
          + setItem("conta", "Conta e backup", cloudUser ? (cloudUser.email || "Backup ativo") : "Backup em nuvem")
          + setItem("baixar", "Baixe o app", "Chrome ou Safari")
          + setItem("pin", "Bloqueio por PIN", pinEnabled() ? "Ativado" : "Desativado")
          + setItem("aparencia", "Aparência", THEMES[themeId()].name)
          + setItem("perfil", "Perfil", String(st.userName || "").trim() || "Nome")
          + setItem("categorias", "Categorias", "Receitas, despesas e origens")
          + setItem("geral", "Geral", "Contas, contato e privacidade")
          + ((isMasterAdmin() || adminKnown === true) ? setItem("admin", "Administração", isMasterAdmin() ? "Administrador mestre" : "Administrador") : "")
          + "</div>", true);
        if(cloudUser && adminKnown === null){
          refreshAdminKnown().then(function(){ if(adminKnown) openSettings(); });
        }
        Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-setpage]"), function(btn){
          btn.addEventListener("click", function(){
            var p = btn.getAttribute("data-setpage");
            openSettings(p);
            if(p === "admin") adminRefresh();
          });
        });
        return;
      }
      var baixarInner = '<div style="display:flex;flex-direction:column;gap:12px">'
        + '<button type="button" class="btn org" id="btnInstallChrome" style="width:100%;padding:16px;font-size:16px">Instalar no Google Chrome</button>'
        + '<button type="button" class="btn ghost" id="btnInstallSafari" style="width:100%;padding:16px;font-size:16px">Instalar no Safari</button>'
        + '<p id="installStatus" style="display:none;font-size:13px;color:var(--mut);margin:0;line-height:1.5"></p></div>';
      var setPages = {
        conta: {t: "Conta e backup", h: ((cloudUser && !guestMode) ? '<div style="display:flex;justify-content:flex-end;margin:2px 2px 0"><button class="btn blu sm" id="sSwap">Trocar de conta</button></div>' : "") + sec("Conta e backup", contaInner) + sec("Apagar dados", apagarInner)},
        baixar: {t: "Baixe o app", h: sec("Baixe o app", baixarInner)},
        pin: {t: "Bloqueio por PIN", h: sec("Bloqueio por PIN", pinInner)},
        aparencia: {t: "Aparência", h: '<div class="set-sec"><div class="set-card">'+aparenciaInner+"</div></div>" + saveFoot},
        perfil: {t: "Perfil", h: sec("Perfil", perfilInner) + saveFoot},
        /* Página Categorias: o ÚNICO lugar onde se gerencia
           categorias, subcategorias, ícones e as opções das origens
           (Vendas, Serviços, Outras origens, Empréstimo). O conteúdo
           é montado por catPanelHTML() e ligado por bindCatPanel()
           logo abaixo. */
        categorias: {t: "Categorias", h: '<div id="catPanel"></div>'},
        admin: {t: "Administração", h: (isMasterAdmin() || adminKnown === true)
          ? '<div class="set-sec"><div class="set-card" id="adminCard">'+adminHTML()+"</div></div>"
          : '<div class="set-sec"><div class="set-card"><div class="kv"><span class="k">Sem acesso</span><span class="v"></span></div></div></div>'},
        geral: {t: "Geral", h: sec("Contas", contasInner) + sec("Contato", contatoInner) + sec("Privacidade e termos", legalInner) + sec("Quem somos", quemInner) + saveFoot}
      };
      var setPg = setPages[page] || setPages.conta;
      openSheet(setPageHead(setPg.t) + setPg.h, true);
      document.getElementById("setBack").addEventListener("click", function(){ openSettings(); });
      var btnInstallChrome = document.getElementById("btnInstallChrome");
      var btnInstallSafari = document.getElementById("btnInstallSafari");
      var installStatus = document.getElementById("installStatus");
      function showInstallStatus(msg){
        if(installStatus){ installStatus.textContent = msg; installStatus.style.display = "block"; }
      }
      function appJaInstalado(){
        return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true;
      }
      if(btnInstallChrome) btnInstallChrome.addEventListener("click", function(){
        if(appJaInstalado()){ showInstallStatus("O app já está instalado neste aparelho."); return; }
        if(deferredInstallPrompt){
          var ev = deferredInstallPrompt;
          deferredInstallPrompt = null;
          ev.prompt();
          if(ev.userChoice) ev.userChoice.then(function(choice){
            showInstallStatus(choice && choice.outcome === "accepted" ? "Instalando o Your DC…" : "Instalação cancelada.");
          }).catch(function(){});
        } else {
          showInstallStatus("O Chrome ainda não liberou a instalação automática neste aparelho. Toque nos três pontinhos ⋮ e em Instalar app.");
        }
      });
      if(btnInstallSafari) btnInstallSafari.addEventListener("click", function(){
        if(appJaInstalado()){ showInstallStatus("O app já está instalado neste aparelho."); return; }
        /* Safari/iOS não permite instalação automática por site:
           abre a folha de compartilhar (onde fica Adicionar à Tela
           de Início) e declara o limite, sem fingir automático. */
        showInstallStatus("A Apple não permite instalar automático pelo site. Na folha que abrir, toque em Adicionar à Tela de Início.");
        if(navigator.share){
          navigator.share({title: "Your DC", url: "https://yourdc.com.br"}).catch(function(){});
        }
      });
      /* Página Categorias: monta o painel (os editores de categoria/
         subcategoria/origem voltam para cá via openSettings). */
      var catPanelEl = document.getElementById("catPanel");
      if(catPanelEl){ catPanelEl.innerHTML = catPanelHTML(); bindCatPanel(); }
      if(page === "admin" && (isMasterAdmin() || adminKnown === true)){
        bindAdmin();
        if(adminState.users === null && adminState.admins === null && !adminState.loading){
          adminRefresh();
        }
      }
      var sLogin = document.getElementById("sLogin");
      if(sLogin) sLogin.addEventListener("click", openLoginSheet);
      var sOut = document.getElementById("sOut");
      if(sOut) sOut.addEventListener("click", cloudSignOut);
      var sOutWipe = document.getElementById("sOutWipe");
      if(sOutWipe) sOutWipe.addEventListener("click", signOutAndWipeDevice);
      var sNewPw = document.getElementById("sNewPw");
      if(sNewPw) sNewPw.addEventListener("click", function(){ openCreateBackupPasswordPage({locked: backupLocked, replace:true}); });
      var sSwap = document.getElementById("sSwap");
      if(sSwap) sSwap.addEventListener("click", swapAccountFlow);
      var sDelAcc = document.getElementById("sDeleteAccount");
      if(sDelAcc) sDelAcc.addEventListener("click", deleteAccountFlow);
      var sPinCreate = document.getElementById("sPinCreate");
      if(sPinCreate) sPinCreate.addEventListener("click", function(){ createPinFlow(true); });
      var sPinChange = document.getElementById("sPinChange");
      if(sPinChange) sPinChange.addEventListener("click", function(){ changePinFlow(true); });
      var sPinOff = document.getElementById("sPinOff");
      if(sPinOff) sPinOff.addEventListener("click", function(){ disablePinFlow(true); });
      var sPinLockNow = document.getElementById("sPinLockNow");
      if(sPinLockNow) sPinLockNow.addEventListener("click", confirmLock);
      var sContato = document.getElementById("sContato");
      if(sContato) sContato.addEventListener("click", openContatoSheet);
      var sPriv = document.getElementById("sPriv");
      if(sPriv) sPriv.addEventListener("click", openPrivacidade);
      var sTermos = document.getElementById("sTermos");
      if(sTermos) sTermos.addEventListener("click", openTermos);
      var sQuem = document.getElementById("sQuem");
      if(sQuem) sQuem.addEventListener("click", openQuemSomos);
      var themeField = document.getElementById("themeField");
      var themeList = document.getElementById("themeList");
      if(themeField && themeList){
        themeField.addEventListener("click", function(){
          var open = themeList.classList.toggle("open");
          themeField.setAttribute("aria-expanded", open ? "true" : "false");
        });
      }
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-theme]"), function(el){
        el.addEventListener("click", function(){
          var id = el.getAttribute("data-theme");
          S.settings.theme = id;
          save(); render();
          var th = THEMES[id];
          var nmEl = document.getElementById("themeFieldNm");
          if(nmEl) nmEl.textContent = th.name;
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-theme]"), function(r){
            var rid = r.getAttribute("data-theme");
            r.setAttribute("aria-selected", rid===id ? "true" : "false");
            var chk = r.querySelector("[data-check]");
            if(chk) chk.textContent = rid===id ? "✓" : "";
          });
          if(themeList) themeList.classList.remove("open");
          if(themeField) themeField.setAttribute("aria-expanded","false");
          toast("Tema aplicado: "+th.name);
        });
      });
      /* Salvar da página atual (Perfil, Aparência ou Geral): grava
         só os campos presentes nesta página (saveSettingsFields) —
         cada página tem o seu Salvar e nenhum campo das outras
         páginas é tocado. Nas páginas sem campos (Conta, PIN,
         Categorias) o botão nem existe. */
      var sSaveBtn = document.getElementById("sSave");
      if(sSaveBtn) sSaveBtn.addEventListener("click", function(){
        saveSettingsFields(); closeSheet(); render(); toast("Configurações salvas.");
      });
      var wipe = document.getElementById("sWipe");
      if(wipe) wipe.addEventListener("click", function(){
        /* Aviso explícito antes de apagar (0.85, exigência do usuário):
           "Você está apagando todos os seus dados, inclusive do
           backup, tem certeza?" — só o "Sim, apagar tudo" apaga.
           Cancelar volta para Conta e backup sem apagar nada. */
        openSheet(sheetHead("Apagar todos os dados")
          + '<p style="font-size:15px;line-height:1.55;margin:0 0 4px">Você está apagando todos os seus dados, inclusive do backup, tem certeza?</p>'
          + '<p style="font-size:14px;line-height:1.55;color:var(--mut);margin:0">Depois de apagado, o backup não pode ser recuperado.</p>'
          + '<div class="foot"><button class="btn ghost" id="wipeCancel">Cancelar</button><button class="btn red-ghost sm" id="wipeGo">Sim, apagar tudo</button></div>');
        document.getElementById("wipeCancel").addEventListener("click", function(){ openSettings("conta"); });
        document.getElementById("wipeGo").addEventListener("click", function(){
          var goBtn = document.getElementById("wipeGo");
          if(goBtn){ goBtn.disabled = true; goBtn.textContent = "Apagando…"; }
          /* Apagar de verdade (0.82, corrigido na 0.85, endurecido na
             0.86): 1) o estado em branco NA MEMÓRIA — a partir daqui
             nenhum envio pode subir dado antigo; 2) limpa TODA a
             persistência local; 3) persiste o branco no aparelho;
             4) marca a nuvem como apagada JÁ AGORA, antes de qualquer
             espera — uma restauração em voo (sessão restaurando no
             boot) encontra a trava e não traz nada de volta; 5) resolve
             QUEM é o usuário da nuvem (a sessão pode ainda não ter
             restaurado em memória — sem isso o delete era pulado em
             silêncio); 6) apaga a linha do backup na nuvem e CONFIRMA
             que ela sumiu (sem subir o branco por cima); 7) só então
             apaga a chave-mestra da memória. A trava vale MESMO se o
             delete falhar: a próxima entrada tenta o delete de novo em
             vez de restaurar. O aviso final espera a nuvem: se ela não
             foi apagada, a pessoa é avisada — senão o backup velho
             voltaria no próximo login. */
          S = blankState();
          clearAllLocalData();
          try{ localStorage.setItem(LS_KEY, JSON.stringify(S)); }catch(e){}
          curTab = "inicio";
          markCloudWiped(cloudUser ? cloudUser.id : null);
          function wipeDone(ok, noSession){
            masterKey = null; masterKeyRec = null;
            closeSheet(); render();
            if(ok) toast("Tudo apagado. App zerado.");
            else if(noSession) toast("Dados apagados neste aparelho. O backup na nuvem será apagado quando você entrar de novo na conta.");
            else toast("Dados apagados neste aparelho, mas o backup na nuvem NÃO foi apagado. Com internet, apague outra vez para ele não voltar.");
          }
          resolveCloudUser().then(function(user){
            if(user) markCloudWiped(user.id);
            if(!user){
              /* Sem sessão neste aparelho, o delete da nuvem não pode
                 ser feito agora (o banco só aceita apagar com a conta
                 logada): a trava já está marcada e a próxima entrada
                 apaga a linha em vez de restaurar os dados. */
              wipeDone(false, !hasStoredAuthToken());
              return;
            }
            if(ensureSb()){
              try{ if(cloudTimer){ clearTimeout(cloudTimer); cloudTimer = null; } }catch(e){}
              cloudPending = false;
              deleteCloudBackup().then(function(ok){ wipeDone(ok); }, function(){ wipeDone(false); });
            }
            else wipeDone(false);
          }, function(){ wipeDone(false); });
        });
      });
    }

    /* ================= Categorias: página das Configurações =================
       Um só lugar para gerenciar tudo: categorias de Receitas e de
       Despesas (com subcategorias, ícone e cor) e as opções das
       origens da venda (Vendas, Serviços, Outras origens e as contas
       do Empréstimo). Toda tela de editar ou excluir diz com todas as
       letras O QUE está sendo alterado e DE ONDE: o nome do item e o
       grupo a que ele pertence. Nada disso muda lançamentos, dívidas
       ou valores já gravados — só as listas de escolha. */
    var catTab = "in";          // in | out | origens (sub-abas do painel)
    var catExpanded = null;     // "tipo:Nome" da categoria expandida
    var catReturn = "settings"; // para onde o editor de categoria volta
    var catDetailCtx = null;    // {type, name} aberto a partir de um gráfico
    var grafMonth = null;       // mês exibido na aba Gráficos
    var evoPeriod = "dia";      // período da Evolução: dia | semana | mes | ano

    function typeLabel(type){ return type==="in"? "Receitas" : "Despesas"; }
    function catCircleHTML(type, c, sm){
      return '<span class="cat-circ'+(sm? " sm":"")+'" style="background:'+catColor(c.name)+'">'+catIcon(type, c.name)+"</span>";
    }
    function subCircleHTML(type, catName, sub){
      var m = subMetaFor(type, catName, sub);
      var col = m.color || catColor(catName);
      var ic = m.icon || "🏷️";
      return '<span class="cat-circ sm" style="background:'+col+'">'+esc(ic)+"</span>";
    }
    function catMonthTotal(type, name, mk){
      var tot = 0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado") return;
        if(type==="in" && t.type!=="in") return;
        if(type==="out" && t.type!=="out") return;
        if(resolveCatName(type, t.category)===name) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }
    function subMonthTotal(type, catName, sub, mk){
      var tot = 0;
      S.txs.forEach(function(t){
        if(monthKey(t.date)!==mk || t.status!=="realizado" || !t.subcategory) return;
        if(type==="in" && t.type!=="in") return;
        if(type==="out" && t.type!=="out") return;
        if(resolveCatName(type, t.category)!==catName) return;
        if(resolveSubName(type, catName, t.subcategory)===sub) tot += t.amount;
      });
      return Math.round(tot*100)/100;
    }

    function catRowHTML(type, c){
      var mk = curMonthKey();
      var tot = catMonthTotal(type, c.name, mk);
      var expanded = catExpanded === type + ":" + c.name;
      var html = '<div class="cat-block"><div class="cat-top">'
        + '<button class="cat-head" data-catexp="'+esc(c.name)+'" data-ctype="'+type+'">'
        + catCircleHTML(type, c)
        + '<span style="flex:1;min-width:0"><span class="nm" style="display:block">'+esc(c.name)+(c.builtin? "" : '<span class="pill-tag">Criada por você</span>')+'</span>'
        + '<span class="mt" style="display:block">'+fmt(tot)+" em "+monthName(mk).split(" de ")[0]+"</span></span>"
        + '<span class="chev">'+(expanded? "▾":"▸")+"</span></button>"
        + '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções da categoria '+esc(c.name)+'" aria-expanded="false">⋮</button>'
        + '<div class="kebab-menu" hidden>'
        + '<button class="kebab-item" data-catact="edit" data-name="'+esc(c.name)+'" data-type="'+type+'">Editar</button>'
        + '<button class="kebab-item" data-catact="newsub" data-name="'+esc(c.name)+'" data-type="'+type+'">Nova subcategoria</button>'
        + '<button class="kebab-item danger" data-catact="del" data-name="'+esc(c.name)+'" data-type="'+type+'">Excluir</button>'
        + "</div></div></div>";
      if(expanded){
        html += '<div class="cat-subs">';
        if(!c.subs.length) html += '<div style="color:var(--mut);font-size:13.5px;padding:6px 0">Sem subcategorias.</div>';
        c.subs.forEach(function(s){
          html += '<div class="sub-block">'+subCircleHTML(type, c.name, s)
            + '<span class="nm">'+esc(s)+'</span><span class="vl">'+fmt(subMonthTotal(type, c.name, s, mk))+"</span>"
            + '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções da subcategoria '+esc(s)+'" aria-expanded="false">⋮</button>'
            + '<div class="kebab-menu" hidden>'
            + '<button class="kebab-item" data-subact="edit" data-cat="'+esc(c.name)+'" data-sub="'+esc(s)+'" data-type="'+type+'">Editar</button>'
            + '<button class="kebab-item danger" data-subact="del" data-cat="'+esc(c.name)+'" data-sub="'+esc(s)+'" data-type="'+type+'">Excluir</button>'
            + "</div></div></div>";
        });
        html += '<button class="cat-add-sub" data-subnew="'+esc(c.name)+'" data-type="'+type+'">+ Nova subcategoria</button>';
        html += "</div>";
      }
      return html + "</div>";
    }

    function originRowHTML(group, id, label, tag, manageable){
      var html = '<div class="cat-block"><div class="cat-top">'
        + '<div class="cat-head" style="cursor:default"><span class="cat-circ sm" style="background:var(--chip);color:var(--txt)">🏷️</span>'
        + '<span style="flex:1;min-width:0"><span class="nm" style="display:block">'+esc(label)+(tag? '<span class="pill-tag">'+tag+"</span>" : "")+"</span></span></div>";
      if(manageable){
        html += '<div class="kebab-wrap"><button class="kebab-btn" data-kebab aria-label="Opções de '+esc(label)+'" aria-expanded="false">⋮</button>'
          + '<div class="kebab-menu" hidden>'
          + '<button class="kebab-item" data-orgact="edit" data-id="'+esc(id)+'" data-group="'+group+'">Editar</button>'
          + '<button class="kebab-item danger" data-orgact="del" data-id="'+esc(id)+'" data-group="'+group+'">Excluir</button>'
          + "</div></div>";
      }
      return html + "</div></div>";
    }

    function origensPanelHTML(){
      var html = "";
      var hiddenO = hiddenOriginsList();
      ["vendas","servicos","outros","emprestimo"].forEach(function(g){
        html += '<div class="cat-group-h"><span class="t">'+LOAN_ORIGIN_GROUPS[g]+"</span>"
          + (g!=="emprestimo"? '<button class="cat-plus sm" data-orgnew="'+g+'" aria-label="Nova opção em '+LOAN_ORIGIN_GROUPS[g]+'">+</button>' : "")
          + "</div>";
        if(g==="emprestimo"){
          ACCOUNTS.forEach(function(a){ html += originRowHTML(g, a.id, accName(a.id), "Conta do app", false); });
          return;
        }
        Object.keys(LOAN_ORIGINS_NOCASH).forEach(function(k){
          if(ORIGIN_GROUP_OF[k]!==g) return;
          if(k==="venda" || k==="fiado") return; // nomes antigos: só valem nos registros já salvos
          if(hiddenO.indexOf(k)>=0) return;
          html += originRowHTML(g, k, originLabel(k), "Padrão", true);
        });
        customOrigins().forEach(function(o){
          if(originGroupOf(o.id)!==g || hiddenO.indexOf(o.id)>=0) return;
          html += originRowHTML(g, o.id, o.label, "Adicionada por você", true);
        });
      });
      return html;
    }

    function catPanelHTML(){
      var html = '<div class="seg" style="display:flex">'
        + '<button data-cseg="in" class="'+(catTab==="in"? "on":"")+'">Receitas</button>'
        + '<button data-cseg="out" class="'+(catTab==="out"? "on":"")+'">Despesas</button>'
        + '<button data-cseg="origens" class="'+(catTab==="origens"? "on":"")+'">Origens</button></div>';
      if(catTab==="origens"){ html += origensPanelHTML(); return html; }
      var type = catTab;
      html += '<div class="cat-group-h"><span class="t">'+typeLabel(type)+'</span><button class="cat-plus" data-catnew aria-label="Nova categoria de '+typeLabel(type)+'">+</button></div>';
      var list = effectiveCats(type);
      if(!list.length) html += '<div class="empty">Nenhuma categoria.</div>';
      list.forEach(function(c){ html += catRowHTML(type, c); });
      return html;
    }

    function refreshCatPanel(){
      var panel = document.getElementById("catPanel");
      if(!panel) return;
      panel.innerHTML = catPanelHTML();
      bindCatPanel();
    }
    function closeKebabMenus(scope){
      Array.prototype.forEach.call((scope||document).querySelectorAll(".kebab-menu"), function(m){ m.hidden = true; });
      Array.prototype.forEach.call((scope||document).querySelectorAll("[data-kebab]"), function(b){ b.setAttribute("aria-expanded","false"); });
    }
    function bindCatPanel(){
      var panel = document.getElementById("catPanel");
      if(!panel) return;
      Array.prototype.forEach.call(panel.querySelectorAll("[data-cseg]"), function(el){
        el.addEventListener("click", function(){ catTab = el.getAttribute("data-cseg"); catExpanded = null; refreshCatPanel(); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-kebab]"), function(btn){
        btn.addEventListener("click", function(){
          var wrap = btn.parentNode;
          var menu = wrap? wrap.querySelector(".kebab-menu") : null;
          var willOpen = !!(menu && menu.hidden);
          closeKebabMenus(panel);
          if(menu && willOpen){ menu.hidden = false; btn.setAttribute("aria-expanded","true"); }
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-catexp]"), function(el){
        el.addEventListener("click", function(){
          var k = el.getAttribute("data-ctype") + ":" + el.getAttribute("data-catexp");
          catExpanded = catExpanded===k? null : k;
          refreshCatPanel();
        });
      });
      var newBtn = panel.querySelector("[data-catnew]");
      if(newBtn) newBtn.addEventListener("click", function(){ catReturn = "settings"; openCatEditor(catTab, null); });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-catact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-catact"), nm = el.getAttribute("data-name"), tp = el.getAttribute("data-type");
          closeKebabMenus(panel);
          if(act==="edit"){ catReturn = "settings"; openCatEditor(tp, nm); }
          else if(act==="newsub"){ openSubEditor(tp, nm, null); }
          else if(act==="del"){ catReturn = "settings"; openCatDeleteConfirm(tp, nm); }
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-subact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-subact"), ct = el.getAttribute("data-cat"), sb = el.getAttribute("data-sub"), tp = el.getAttribute("data-type");
          closeKebabMenus(panel);
          if(act==="edit") openSubEditor(tp, ct, sb);
          else if(act==="del") openSubDeleteConfirm(tp, ct, sb);
        });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-subnew]"), function(el){
        el.addEventListener("click", function(){ openSubEditor(el.getAttribute("data-type"), el.getAttribute("data-subnew"), null); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-orgnew]"), function(el){
        el.addEventListener("click", function(){ openOriginEditor(el.getAttribute("data-orgnew"), null); });
      });
      Array.prototype.forEach.call(panel.querySelectorAll("[data-orgact]"), function(el){
        el.addEventListener("click", function(){
          var act = el.getAttribute("data-orgact"), id = el.getAttribute("data-id"), g = el.getAttribute("data-group");
          closeKebabMenus(panel);
          if(act==="edit") openOriginEditor(g, id);
          else if(act==="del") openOriginDeleteConfirm(g, id);
        });
      });
    }
    /* Tocar fora de um menu de três pontos (Categorias) fecha o menu. */
    document.addEventListener("click", function(e){
      var t = e.target;
      if(t && typeof t.closest==="function" && (t.closest("[data-kebab]") || t.closest(".kebab-menu"))) return;
      closeKebabMenus(document);
    });

    /* ---------- Escolha de ícone e cor (categoria e subcategoria) ---------- */
    var CAT_ICON_CHOICES = ["🍔","🛒","🏠","🚗","💊","🎮","📚","👕","💸","💵","📌","💼","🛠️","%","📈","🤝","🛍️","📊","🏦","📋","🎫","↩️","🎁","⭐","❤️","⚽","✈️","🐶","💡","📱","🎵","🍕","☕","🔧","💰","🎓","🚌","⛽","🎬","📦","🏷️","🎯"];
    var CAT_COLOR_CHOICES = PALETTE.concat(["#7ed957","#ffb340","#c39bff","#7cc7ff","#ffd28a","#f49be1","#4fe3c1","#8ab8ff","#ffe066","#a8e063","#c9ced6"]);
    function iconColorPickersHTML(selIcon, selColor){
      return '<div class="field"><label>Ícone</label><div class="icon-grid" id="pickIcons">'
        + CAT_ICON_CHOICES.map(function(ic){ return '<button type="button" data-pickicon="'+esc(ic)+'" class="'+(ic===selIcon? "sel":"")+'" aria-label="Ícone '+esc(ic)+'">'+ic+"</button>"; }).join("")
        + '</div></div>'
        + '<div class="field"><label>Cor do círculo</label><div class="color-grid" id="pickColors">'
        + CAT_COLOR_CHOICES.map(function(col){ return '<button type="button" data-pickcolor="'+col+'" class="'+(col===selColor? "sel":"")+'" style="background:'+col+'" aria-label="Cor '+col+'"></button>'; }).join("")
        + "</div></div>";
    }
    function bindIconColorPickers(state){
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickicon]"), function(b){
        b.addEventListener("click", function(){
          state.icon = b.getAttribute("data-pickicon");
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickicon]"), function(x){ x.classList.toggle("sel", x===b); });
        });
      });
      Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickcolor]"), function(b){
        b.addEventListener("click", function(){
          state.color = b.getAttribute("data-pickcolor");
          Array.prototype.forEach.call(sheetEl.querySelectorAll("[data-pickcolor]"), function(x){ x.classList.toggle("sel", x===b); });
        });
      });
    }
    function backToCatSettings(subTab, expandKey){
      if(subTab) catTab = subTab;
      if(expandKey) catExpanded = expandKey;
      openSettings("categorias");
    }
